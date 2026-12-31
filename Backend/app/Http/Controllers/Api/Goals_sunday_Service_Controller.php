<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Goals_sunday_service_request;
use App\Models\Availabilitie;
use App\Models\Goal_sunday_service;
use App\Models\Notification;
use App\Models\Sunday_service;
use App\Models\Utilisateur;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class Goals_sunday_Service_Controller extends Controller
{
    /**
     * Liste paginée avec filtres. GET /api/sunday-goals
     */
    public function index(Request $request): JsonResponse
    {
        $this->verifierAdmin($request);

        $filtres = $request->validate([
            'sunday_service_id' => ['nullable', 'integer'],
            'status' => ['nullable', Rule::in(['in_progress', 'achieved', 'not_achieved', 'cancelled'])],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'search' => ['nullable', 'string', 'max:100'],
            'sort' => ['nullable', Rule::in(['service_date', 'target_count', 'created_at'])],
            'direction' => ['nullable', Rule::in(['asc', 'desc'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        // Statuts mis à jour avant de filtrer
        Goal_sunday_service::with('sundayService')->get()->each->actualiserStatut();

        $tri = $filtres['sort'] ?? 'service_date';
        $sens = $filtres['direction'] ?? 'asc';
        $aujourdhui = today()->toDateString();

        $dateSubquery = Sunday_service::select('service_date')
            ->whereColumn('sunday_services.id', 'goals_sundays_service.sunday_service_id');

        $query = Goal_sunday_service::query()
            ->with('sundayService')
            ->when($filtres['sunday_service_id'] ?? null, fn ($q, $v) => $q->where('sunday_service_id', $v))
            ->when($filtres['status'] ?? null, fn ($q, $v) => $q->where('status', $v))
            ->when($filtres['from'] ?? null, fn ($q, $v) => $q->whereHas('sundayService', fn ($s) => $s->whereDate('service_date', '>=', $v)))
            ->when($filtres['to'] ?? null, fn ($q, $v) => $q->whereHas('sundayService', fn ($s) => $s->whereDate('service_date', '<=', $v)))
            ->when($filtres['search'] ?? null, fn ($q, $v) => $q->whereHas('sundayService', fn ($s) => $s->where('location', 'like', '%'.addcslashes($v, '%_\\').'%')));

        if ($tri === 'service_date' && $sens === 'asc') {
            $query
                ->orderByRaw(
                    'CASE WHEN ('.$dateSubquery->toSql().') >= ? THEN 0 ELSE 1 END ASC',
                    [$aujourdhui]
                )
                ->orderBy($dateSubquery, 'asc');
        } else {
            $query->orderBy(
                $tri === 'service_date' ? $dateSubquery : $tri,
                $sens
            );
        }

        $page = $query
            ->orderBy('id')
            ->paginate($filtres['per_page'] ?? 5)
            ->withQueryString();

        return response()->json($page);
    }

    /**
     * Objectifs vus par le berger connecté : sa part et SES brebis présentes.
     * GET /api/sunday-goals/mine
     */
    public function mine(Request $request): JsonResponse
    {
        // Objectifs maintenus, sur des cultes non annulés
        $objectifs = Goal_sunday_service::with('sundayService')
            ->where('status', '!=', 'cancelled')
            ->whereHas('sundayService', fn ($q) => $q->where('status', '!=', 'cancelled'))
            ->get();

        // Mes brebis pointées « Présent », comptées par culte
        $presents = Availabilitie::query()
            ->where('status', Availabilitie::STATUS_PRESENT)
            ->whereIn('sunday_service_id', $objectifs->pluck('sunday_service_id'))
            ->whereHas('brebis', fn ($q) => $q->where('utilisateur_id', $request->user()->id))
            ->selectRaw('sunday_service_id, COUNT(*) as total')
            ->groupBy('sunday_service_id')
            ->pluck('total', 'sunday_service_id');

        $date = fn (Goal_sunday_service $o) => Carbon::parse($o->sundayService->service_date)->toDateString();
        $aujourdhui = today()->toDateString();

        // Tous les cultes à venir et les 3 derniers passés
        [$aVenir, $passes] = $objectifs->partition(fn ($o) => $date($o) >= $aujourdhui);

        $data = $aVenir->sortBy($date)
            ->concat($passes->sortByDesc($date)->take(3))
            ->map(fn (Goal_sunday_service $o) => [
                'id' => $o->id,
                'target_count' => (int) $o->target_count,
                'count_per_berger' => (int) $o->count_per_berger,
                'present_count' => (int) ($presents[$o->sunday_service_id] ?? 0),
                'sunday_service' => [
                    'id' => $o->sundayService->id,
                    'service_date' => $date($o),
                    'start_time' => $o->sundayService->start_time,
                    'location' => $o->sundayService->location,
                ],
            ])
            ->values();

        return response()->json(['data' => $data]);
    }

    /**
     * Création. POST /api/sunday-goals
     */
    public function store(Goals_sunday_service_request $request): JsonResponse
    {
        $donnees = $request->validated();

        abort_if(
            Goal_sunday_service::where('sunday_service_id', $donnees['sunday_service_id'])->exists(),
            422,
            'Ce culte a déjà un objectif. Modifiez-le.'
        );

        return $this->enregistrer(new Goal_sunday_service(['created_by' => $request->user()->id]), $donnees, $request);
    }

    /**
     * Détail. GET /api/sunday-goals/{id}
     */
    public function show(Request $request, Goal_sunday_service $goal_sunday_service): JsonResponse
    {
        $this->verifierAdmin($request);

        return response()->json(['data' => $goal_sunday_service->actualiserStatut()]);
    }

    /**
     * Modification. PUT /api/sunday-goals/{id}
     */
    public function update(Goals_sunday_service_request $request, Goal_sunday_service $goal_sunday_service): JsonResponse
    {
        $donnees = $request->validated();

        abort_if(
            Goal_sunday_service::where('sunday_service_id', $donnees['sunday_service_id'])
                ->whereKeyNot($goal_sunday_service->id)
                ->exists(),
            422,
            'Ce culte a déjà un objectif.'
        );

        // Un objectif dont le culte est passé reste tel quel
        abort_if(
            Carbon::parse($goal_sunday_service->sundayService->service_date)->lt(today()),
            422,
            'Le culte de cet objectif est déjà passé.'
        );

        return $this->enregistrer($goal_sunday_service, $donnees, $request);
    }

    /**
     * Suppression. DELETE /api/sunday-goals/{id}
     */
    public function destroy(Request $request, Goal_sunday_service $goal_sunday_service): JsonResponse
    {
        $this->verifierAdmin($request);

        $goal_sunday_service->delete();

        return response()->json(['message' => 'Objectif supprimé.']);
    }

    // Calcule la part, enregistre et prévient les bergers
    private function enregistrer(Goal_sunday_service $objectif, array $donnees, Request $request): JsonResponse
    {
        $culte = Sunday_service::findOrFail($donnees['sunday_service_id']);

        abort_if(
            $culte->status === 'cancelled' || Carbon::parse($culte->service_date)->lt(today()),
            422,
            'Ce culte est annulé ou déjà passé.'
        );

        $bergers = Utilisateur::where('role', 'berger')->where('status', 'actif')->get();
        abort_if($bergers->isEmpty(), 422, 'Aucun berger actif.');

        $part = (int) ceil($donnees['target_count'] / $bergers->count());
        $nouveau = ! $objectif->exists;

        DB::transaction(function () use ($objectif, $donnees, $culte, $bergers, $part, $nouveau, $request) {
            $objectif->fill($donnees + [
                'bergers_count' => $bergers->count(),
                'count_per_berger' => $part,
            ])->save();

            // Rien à renvoyer si ni le culte ni les chiffres n'ont changé
            if (! $nouveau && ! $objectif->wasChanged(['sunday_service_id', 'target_count', 'count_per_berger'])) {
                return;
            }

            $date = Carbon::parse($culte->service_date)->locale('fr')->translatedFormat('l j F Y');
            $heure = $culte->start_time ? ' à '.substr($culte->start_time, 0, 5) : '';
            $lieu = $culte->location ? " ({$culte->location})" : '';

            foreach ($bergers as $berger) {
                Notification::create([
                    'utilisateur_id' => $berger->id,
                    'created_by' => $request->user()->id,
                    'type' => 'system',
                    'title' => $nouveau ? 'Objectif du culte' : 'Objectif du culte mis à jour',
                    'message' => "Bonjour {$berger->prenom}, nous t'attendons le {$date}{$heure}{$lieu} ! "
                        ."Ensemble, visons {$objectif->target_count} personnes : ta part est de {$part}. "
                        .'Invite tes brebis dès maintenant, nous comptons sur toi !',
                    'is_broadcast' => false,
                    'is_read' => false,
                ]);
            }
        });
        $objectif->unsetRelation('sundayService'); // recharge le nouveau culte

        return response()->json([
            'message' => "Objectif enregistré : {$part} personnes par berger.",
            'data' => $objectif->actualiserStatut(),
        ], $nouveau ? 201 : 200);
    }

    /**
     * PDF des brebis présentes. GET /api/sunday-goals/{id}/export/pdf
     */
    public function exporterPresents(Request $request, Goal_sunday_service $goal_sunday_service): Response
    {
        $this->verifierAdmin($request);

        $objectif = $goal_sunday_service->actualiserStatut();
        $culte = $objectif->sundayService;

        // Classées par berger, puis par nom de brebis
        $presents = Availabilitie::with('brebis.utilisateur:id,nom,prenom')
            ->where('sunday_service_id', $culte->id)
            ->where('status', Availabilitie::STATUS_PRESENT)
            ->get()
            ->pluck('brebis')
            ->sortBy(fn ($b) => mb_strtolower("{$b->utilisateur?->nom} {$b->utilisateur?->prenom} {$b->nom}"))
            ->values();

        return Pdf::loadView('exports.sunday_presents', compact('objectif', 'culte', 'presents'))
            ->setPaper('a4', 'landscape')
            ->download('presents_'.$culte->service_date->format('Y-m-d').'.pdf');
    }

    /**
     * Présents par berger. GET /api/sunday-goals/{id}/details
     */
    public function details(Request $request, Goal_sunday_service $goal_sunday_service): JsonResponse
    {
        $this->verifierAdmin($request);

        $objectif = $goal_sunday_service->actualiserStatut();

        $presents = Availabilitie::with('brebis')
            ->where('sunday_service_id', $objectif->sunday_service_id)
            ->where('status', Availabilitie::STATUS_PRESENT)
            ->get()
            ->pluck('brebis')
            ->groupBy('utilisateur_id');

        // Les bergers actifs (même à 0) et toute personne qui a des brebis présentes
        $bergers = Utilisateur::query()
            ->where(fn ($q) => $q->where('role', 'berger')->where('status', 'actif'))
            ->orWhereIn('id', $presents->keys())
            ->orderBy('nom')
            ->orderBy('prenom')
            ->get()
            ->map(function (Utilisateur $u) use ($presents) {
                $brebis = $presents->get($u->id, collect())->sortBy('nom')->values();

                return [
                    'id' => $u->id,
                    'nom' => $u->nom,
                    'prenom' => $u->prenom,
                    'presents' => $brebis->count(),
                    'brebis' => $brebis->map(fn ($b) => $b->only(['id', 'nom', 'numero'])),
                ];
            });

        return response()->json([
            'bergers' => $bergers,
            'total' => $bergers->sum('presents'),
        ]);
    }

    /**
     * Nombre de bergers actifs, pour l'estimation. GET /api/sunday-goals/bergers-count
     */
    public function bergersCount(Request $request): JsonResponse
    {
        $this->verifierAdmin($request);

        return response()->json([
            'total' => Utilisateur::where('role', 'berger')->where('status', 'actif')->count(),
        ]);
    }

    private function verifierAdmin(Request $request): void
    {
        abort_unless($request->user()?->isAdmin(), 403, 'Accès réservé à l\'administrateur.');
    }
}