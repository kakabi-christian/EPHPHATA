<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Availabilitie;
use App\Models\Feedback;
use App\Models\Goal;
use App\Models\Notification;
use App\Models\Sunday_service;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;

/**
 * Statistiques personnelles : chacun ne consulte que SES données (lecture seule).
 */
class StatsController extends Controller
{
    /**
     * Vue d'ensemble : brebis, présences, cultes, objectifs, notifications.
     */
    public function index(Request $request): JsonResponse
    {
        $filtres = $this->filtres($request);
        [$du, $au] = $this->periode($filtres);
        $id = $request->user()->id;

        return response()->json([
            'periode' => ['nom' => $filtres['period'] ?? 'month', 'from' => $du, 'to' => $au],
            'brebis' => $this->statsBrebis($request, $du, $au),
            'presences' => $this->statsPresences($id, $filtres, $du, $au),
            'cultes' => $this->statsCultes($id),
            'objectifs' => $this->statsObjectifs($request, $du, $au),
            'notifications' => [
                'total' => Notification::where('utilisateur_id', $id)->count(),
                'non_lues' => Notification::where('utilisateur_id', $id)->where('is_read', false)->count(),
            ],
            'mon_avis' => Feedback::where('utilisateur_id', $id)->value('rating'),
        ]);
    }

    /**
     * Détail par brebis : paginé, avec recherche et tri.
     */
    public function brebis(Request $request): JsonResponse
    {
        $filtres = $this->filtres($request);
        [$du, $au] = $this->periode($filtres);

        $query = $request->user()->brebis();

        if (! empty($filtres['search'])) {
            $terme = '%' . addcslashes($filtres['search'], '%_\\') . '%';
            $query->where(fn ($q) => $q->where('nom', 'like', $terme)->orWhere('numero', 'like', $terme));
        }

        if (! empty($filtres['brebis_id'])) {
            $query->whereKey($filtres['brebis_id']);
        }

        // Un compteur par statut, limité aux cultes de la période
        foreach (['present' => 'presents', 'absent' => 'absents', 'uncertain' => 'incertains'] as $statut => $alias) {
            $query->withCount(["availabilities as {$alias}" => function (Builder $q) use ($statut, $du, $au) {
                $q->where('status', $statut)
                    ->whereHas('sundayService', function (Builder $culte) use ($du, $au) {
                        $culte->where('status', '!=', 'cancelled');
                        if ($du) {
                            $culte->whereDate('service_date', '>=', $du);
                        }
                        if ($au) {
                            $culte->whereDate('service_date', '<=', $au);
                        }
                    });
            }]);
        }

        match ($filtres['sort'] ?? 'nom') {
            'presents' => $query->orderByDesc('presents'),
            'absents' => $query->orderByDesc('absents'),
            default => null,
        };

        $page = $query->orderBy('nom')
            ->paginate((int) ($filtres['per_page'] ?? 10))
            ->withQueryString();

        $page->getCollection()->transform(function ($brebis) {
            $reponses = $brebis->presents + $brebis->absents + $brebis->incertains;
            $brebis->taux_presence = $this->pourcentage($brebis->presents, $reponses);

            return $brebis;
        });

        return response()->json($page);
    }

    private function filtres(Request $request): array
    {
        return $request->validate([
            'period' => ['nullable', Rule::in(['day', 'week', 'month', 'semester', 'year', 'all', 'custom'])],
            'from' => ['nullable', 'required_if:period,custom', 'date_format:Y-m-d'],
            'to' => ['nullable', 'required_if:period,custom', 'date_format:Y-m-d', 'after_or_equal:from'],
            'sunday_service_id' => ['nullable', 'integer'],
            'brebis_id' => ['nullable', 'integer'],
            'search' => ['nullable', 'string', 'max:100'],
            'sort' => ['nullable', Rule::in(['nom', 'presents', 'absents'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);
    }

    /**
     * Bornes de la période au format AAAA-MM-JJ (null = sans limite).
     */
    private function periode(array $filtres): array
    {
        [$du, $au] = match ($filtres['period'] ?? 'month') {
            'day' => [today(), today()],
            'week' => [today()->startOfWeek(), today()->endOfWeek()],
            'month' => [today()->startOfMonth(), today()->endOfMonth()],
            'semester' => [today()->subMonthsNoOverflow(6), today()],
            'year' => [today()->startOfYear(), today()->endOfYear()],
            'custom' => [Carbon::parse($filtres['from']), Carbon::parse($filtres['to'])],
            'all' => [null, null],
        };

        return [$du?->toDateString(), $au?->toDateString()];
    }

    private function statsBrebis(Request $request, ?string $du, ?string $au): array
    {
        $liste = $request->user()->brebis()->get(['id', 'adresse', 'created_at']);

        $nouvelles = $liste->filter(function ($brebis) use ($du, $au) {
            $date = $brebis->created_at?->toDateString();

            return (! $du || $date >= $du) && (! $au || $date <= $au);
        });

        // Évolution sur les 6 derniers mois
        $evolution = collect(range(5, 0))->map(function (int $recul) use ($liste) {
            $mois = today()->startOfMonth()->subMonths($recul);
            $cle = $mois->format('Y-m');

            return [
                'mois' => $cle,
                'nouvelles' => $liste->filter(fn ($b) => $b->created_at?->format('Y-m') === $cle)->count(),
                'total' => $liste->filter(fn ($b) => $b->created_at?->lte($mois->copy()->endOfMonth()))->count(),
            ];
        })->values();

        $avecAdresse = $liste->filter(fn ($b) => filled($b->adresse))->count();

        return [
            'total' => $liste->count(),
            'nouvelles' => $nouvelles->count(),
            'avec_adresse' => $avecAdresse,
            'sans_adresse' => $liste->count() - $avecAdresse,
            'evolution' => $evolution,
        ];
    }

    private function statsPresences(int $utilisateurId, array $filtres, ?string $du, ?string $au): array
    {
        // Requête de base : mes brebis, cultes non annulés, dans la période
        $base = function () use ($utilisateurId, $filtres, $du, $au) {
            return Availabilitie::query()
                ->join('brebis', 'brebis.id', '=', 'availabilities.brebis_id')
                ->join('sunday_services', 'sunday_services.id', '=', 'availabilities.sunday_service_id')
                ->where('brebis.utilisateur_id', $utilisateurId)
                ->where('sunday_services.status', '!=', 'cancelled')
                ->when($du, fn ($q) => $q->whereDate('sunday_services.service_date', '>=', $du))
                ->when($au, fn ($q) => $q->whereDate('sunday_services.service_date', '<=', $au))
                ->when($filtres['sunday_service_id'] ?? null, fn ($q, $v) => $q->where('sunday_services.id', $v))
                ->when($filtres['brebis_id'] ?? null, fn ($q, $v) => $q->where('brebis.id', $v));
        };

        $totaux = $base()
            ->selectRaw('availabilities.status as statut, COUNT(*) as total')
            ->groupBy('availabilities.status')
            ->toBase()
            ->pluck('total', 'statut');

        $compte = fn (string $statut) => (int) ($totaux[$statut] ?? 0);
        $reponses = $compte('present') + $compte('absent') + $compte('uncertain');

        $parCulte = $base()
            ->selectRaw('sunday_services.id as culte_id, sunday_services.service_date as date_culte, availabilities.status as statut, COUNT(*) as total')
            ->groupBy('sunday_services.id', 'sunday_services.service_date', 'availabilities.status')
            ->orderBy('sunday_services.service_date')
            ->toBase()
            ->get()
            ->groupBy('culte_id')
            ->map(function ($lignes, $culteId) {
                $valeur = fn (string $statut) => (int) ($lignes->firstWhere('statut', $statut)->total ?? 0);

                return [
                    'sunday_service_id' => (int) $culteId,
                    'date' => substr((string) $lignes->first()->date_culte, 0, 10),
                    'present' => $valeur('present'),
                    'absent' => $valeur('absent'),
                    'uncertain' => $valeur('uncertain'),
                    'pending' => $valeur('pending'),
                ];
            })
            ->values();

        $motifs = $base()
            ->where('availabilities.status', 'absent')
            ->whereNotNull('availabilities.absence_reason')
            ->selectRaw('availabilities.absence_reason as motif, COUNT(*) as total')
            ->groupBy('availabilities.absence_reason')
            ->orderByDesc('total')
            ->limit(5)
            ->toBase()
            ->get();

        $plusAbsentes = $base()
            ->where('availabilities.status', 'absent')
            ->selectRaw('brebis.id, brebis.nom, brebis.numero, COUNT(*) as absences')
            ->groupBy('brebis.id', 'brebis.nom', 'brebis.numero')
            ->orderByDesc('absences')
            ->limit(5)
            ->toBase()
            ->get();

        return [
            'present' => $compte('present'),
            'absent' => $compte('absent'),
            'uncertain' => $compte('uncertain'),
            'pending' => $compte('pending'),
            'taux_presence' => $this->pourcentage($compte('present'), $reponses),
            'par_culte' => $parCulte,
            'motifs_absence' => $motifs,
            'plus_absentes' => $plusAbsentes,
        ];
    }

    private function statsCultes(int $utilisateurId): array
    {
        $prochain = Sunday_service::where('status', 'scheduled')
            ->whereDate('service_date', '>=', today())
            ->orderBy('service_date')
            ->first();

        if (! $prochain) {
            return ['prochain' => null];
        }

        $pointees = Availabilitie::where('sunday_service_id', $prochain->id)
            ->where('status', '!=', 'pending')
            ->whereHas('brebis', fn ($q) => $q->where('utilisateur_id', $utilisateurId))
            ->count();

        return [
            'prochain' => [
                'id' => $prochain->id,
                'date' => $prochain->service_date->toDateString(),
                'start_time' => $prochain->start_time,
                'location' => $prochain->location,
                'brebis_pointees' => $pointees,
            ],
        ];
    }

    private function statsObjectifs(Request $request, ?string $du, ?string $au): array
    {
        $actuel = $request->user()->brebis()->count();

        // Objectifs dont la durée croise la période choisie
        $objectifs = Goal::where('utilisateur_id', $request->user()->id)
            ->when($du, fn ($q) => $q->whereDate('end_date', '>=', $du))
            ->when($au, fn ($q) => $q->whereDate('start_date', '<=', $au))
            ->orderBy('end_date')
            ->get();

        $atteints = $objectifs->where('status', 'achieved')->count();
        $manques = $objectifs->where('status', 'not_achieved')->count();

        return [
            'total' => $objectifs->count(),
            'en_cours' => $objectifs->where('status', 'in_progress')->count(),
            'atteints' => $atteints,
            'non_atteints' => $manques,
            'annules' => $objectifs->where('status', 'cancelled')->count(),
            'taux_reussite' => $this->pourcentage($atteints, $atteints + $manques),
            'liste' => $objectifs->map(function (Goal $goal) use ($actuel) {
                $compte = $goal->final_count ?? $actuel;

                return [
                    'id' => $goal->id,
                    'title' => $goal->title,
                    'period' => $goal->period,
                    'start_date' => $goal->start_date->toDateString(),
                    'end_date' => $goal->end_date->toDateString(),
                    'status' => $goal->status,
                    'initial_count' => $goal->initial_count,
                    'target_count' => $goal->target_count,
                    'actuel' => $compte,
                    'reste' => max($goal->target_count - $compte, 0),
                    'progression' => min($this->pourcentage($compte, $goal->target_count), 100),
                    'echu' => $goal->status === 'in_progress' && $goal->end_date->lt(today()),
                ];
            })->values(),
        ];
    }

    private function pourcentage(int $valeur, int $total): int
    {
        return $total > 0 ? (int) round($valeur * 100 / $total) : 0;
    }
}