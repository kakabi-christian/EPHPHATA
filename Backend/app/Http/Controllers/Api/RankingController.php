<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\RankingRequest;
use App\Models\Availabilitie;
use App\Models\Notification;
use App\Models\Ranking;
use App\Models\Utilisateur;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class RankingController extends Controller
{
    // Colonne de la table "brebis" qui désigne le berger
    private const BERGER = 'utilisateur_id';

    /** Classement filtré et paginé. GET /api/rankings */
    public function index(RankingRequest $request): JsonResponse
    {
        $f = $request->validated();
        [$periode, $debut] = $this->calculer($f['periode'] ?? 'mois', $f['date'] ?? null);

        $page = Ranking::with('berger:id,nom,prenom,email,numero,photo,status')
            ->where('period_type', $periode)
            ->whereDate('period_start', $debut)
            ->when($f['search'] ?? null, fn ($q, $s) => $q->whereHas('berger', fn ($b) => $b->where(
                fn ($w) => $w->where('nom', 'like', "%{$s}%")
                    ->orWhere('prenom', 'like', "%{$s}%")
                    ->orWhere('numero', 'like', "%{$s}%"))))
            ->when(isset($f['min_presents']), fn ($q) => $q->where('presents_count', '>=', $f['min_presents']))
            ->when(isset($f['max_presents']), fn ($q) => $q->where('presents_count', '<=', $f['max_presents']))
            ->when(isset($f['min_brebis']), fn ($q) => $q->where('total_brebis', '>=', $f['min_brebis']))
            ->when(($f['presence'] ?? null) === 'avec', fn ($q) => $q->where('presents_count', '>', 0))
            ->when(($f['presence'] ?? null) === 'sans', fn ($q) => $q->where('presents_count', 0))
            ->orderBy($f['tri'] ?? 'presents_count', $f['direction'] ?? 'desc')
            ->orderBy('position')
            ->orderBy('id')
            ->paginate($f['per_page'] ?? 10);

        // Indique à l'interface les messages déjà envoyés (pour griser les boutons)
        $page->getCollection()->transform(function (Ranking $r) {
            $r->setAttribute('felicite', $this->dejaEnvoye($r, true));
            $r->setAttribute('encourage', $this->dejaEnvoye($r, false));

            return $r;
        });

        return response()->json($page);
    }

    /** Recalcule une période. POST /api/rankings */
    public function store(RankingRequest $request): JsonResponse
    {
        $f = $request->validated();
        $this->calculer($f['periode'] ?? 'mois', $f['date'] ?? null);

        return response()->json(['message' => 'Classement mis à jour.'], 201);
    }

    public function show(Request $request, Ranking $ranking): JsonResponse
    {
        $this->adminSeulement($request);

        return response()->json(['data' => $ranking->load('berger:id,nom,prenom,email,numero,photo,status')]);
    }

    /** Recalcule la période d'une ligne. PUT /api/rankings/{ranking} */
    public function update(Request $request, Ranking $ranking): JsonResponse
    {
        $this->adminSeulement($request);
        $this->calculer($ranking->period_type, $ranking->period_start->toDateString());

        return response()->json(['message' => 'Classement mis à jour.', 'data' => $ranking->fresh('berger')]);
    }

    public function destroy(Request $request, Ranking $ranking): JsonResponse
    {
        $this->adminSeulement($request);
        $ranking->delete();

        return response()->json(['message' => 'Ligne supprimée.']);
    }

    /** POST /api/rankings/{ranking}/feliciter */
    public function feliciter(Request $request, Ranking $ranking): JsonResponse
    {
        return $this->bouton($request, $ranking, true);
    }

    /** POST /api/rankings/{ranking}/encourager */
    public function encourager(Request $request, Ranking $ranking): JsonResponse
    {
        return $this->bouton($request, $ranking, false);
    }

    /** Envoie à tous les bergers. POST /api/rankings/notify */
    public function notifier(RankingRequest $request): JsonResponse
    {
        $f = $request->validated();
        $n = $this->notifierTous($f['periode'] ?? 'semaine', $f['date'] ?? null, $request->user()->id);

        return response()->json(['message' => "{$n} notification(s) envoyée(s)."]);
    }

    /**
     * Félicite les bergers au moins à la moyenne (avec une présence), encourage les autres.
     * Aussi utilisé par l'envoi automatique.
     */
    public function notifierTous(string $periode, ?string $date = null, ?int $auteur = null): int
    {
        [$periode, $debut] = $this->calculer($periode, $date);

        $lignes = Ranking::where('period_type', $periode)->whereDate('period_start', $debut)->get();

        // Aucun culte sur la période : on n'envoie rien
        if (! $lignes->max('services_count')) {
            return 0;
        }

        $lignes = $lignes->where('total_brebis', '>', 0);
        $moyenne = $lignes->avg('presents_count');
        $envoyes = 0;

        foreach ($lignes as $r) {
            // Un seul message par berger et par période
            if ($this->dejaEnvoye($r, true) || $this->dejaEnvoye($r, false)) {
                continue;
            }
            $bravo = $r->presents_count > 0 && $r->presents_count >= $moyenne;
            $this->envoyer($r, $bravo, $auteur);
            $envoyes++;
        }

        return $envoyes;
    }

    private function bouton(Request $request, Ranking $ranking, bool $bravo): JsonResponse
    {
        $this->adminSeulement($request);
        $data = $request->validate(['message' => ['nullable', 'string', 'max:1000']]);

        if ($this->dejaEnvoye($ranking, $bravo)) {
            return response()->json(['message' => 'Ce message a déjà été envoyé pour cette période.'], 422);
        }

        $this->envoyer($ranking, $bravo, $request->user()->id, $data['message'] ?? null);

        return response()->json(['message' => $bravo ? 'Félicitations envoyées.' : 'Encouragement envoyé.']);
    }

    private function envoyer(Ranking $r, bool $bravo, ?int $auteur, ?string $texte = null): void
    {
        $prenom = $r->berger->prenom;

        Notification::create([
            'utilisateur_id' => $r->berger_id,
            'created_by' => $auteur,
            'type' => 'system',
            'title' => $this->titre($r, $bravo),
            'message' => $texte ?: ($bravo
                ? "Bravo {$prenom} ! {$r->presents_count} présence(s) parmi vos brebis, position {$r->position}. Merci pour votre travail."
                : "Courage {$prenom} ! {$r->presents_count} présence(s) parmi vos brebis sur cette période. Continuez à les accompagner, nous sommes avec vous."),
            'is_broadcast' => false,
            'is_read' => false,
        ]);
    }

    private function titre(Ranking $r, bool $bravo): string
    {
        $noms = ['jour' => 'jour', 'semaine' => 'semaine', 'mois' => 'mois', 'annee' => 'année', 'tout' => 'total'];

        return ($bravo ? 'Félicitations' : 'Encouragement')
            ." ({$noms[$r->period_type]} du {$r->period_start->format('d/m/Y')})";
    }

    private function dejaEnvoye(Ranking $r, bool $bravo): bool
    {
        return Notification::where('utilisateur_id', $r->berger_id)
            ->where('title', $this->titre($r, $bravo))
            ->exists();
    }

    private function adminSeulement(Request $request): void
    {
        abort_unless($request->user()?->role === 'admin', 403, 'Réservé à l’administrateur.');
    }

    /** Calcule la période et enregistre les positions 1, 2, 3… */
    private function calculer(string $periode, ?string $date): array
    {
        $jour = Carbon::parse($date ?? now());

        [$debut, $fin] = match ($periode) {
            'jour' => [$jour->copy()->startOfDay(), $jour->copy()->endOfDay()],
            'semaine' => [$jour->copy()->startOfWeek(), $jour->copy()->endOfWeek()],
            'mois' => [$jour->copy()->startOfMonth(), $jour->copy()->endOfMonth()],
            'annee' => [$jour->copy()->startOfYear(), $jour->copy()->endOfYear()],
            'tout' => [Carbon::create(2000, 1, 1), Carbon::create(2100, 12, 31)],
        };

        // Tous les cultes non annulés de la période, même à venir
        $cultes = DB::table('sunday_services')
            ->whereDate('service_date', '>=', $debut->toDateString())
            ->whereDate('service_date', '<=', $fin->toDateString())
            ->where('status', '!=', 'cancelled')
            ->pluck('id');

        // Pour le taux : cultes passés, ou déjà pointés
        $nbCultes = DB::table('sunday_services as s')
            ->whereIn('s.id', $cultes)
            ->where(fn ($q) => $q->whereDate('s.service_date', '<=', now()->toDateString())
                ->orWhereIn('s.id', Availabilitie::where('status', '!=', Availabilitie::STATUS_PENDING)
                    ->select('sunday_service_id')))
            ->count();

        $col = self::BERGER;

        $brebis = DB::table('brebis')
            ->where('created_at', '<=', $fin)
            ->selectRaw("$col as berger, COUNT(*) as total, SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) as nouvelles", [$debut])
            ->groupBy($col)
            ->get()->keyBy('berger');

        // Présences lues avec le modèle Availabilitie
        $presences = Availabilitie::query()
            ->join('brebis as b', 'b.id', '=', 'availabilities.brebis_id')
            ->whereIn('availabilities.sunday_service_id', $cultes)
            ->selectRaw("b.$col as berger,
                SUM(CASE WHEN availabilities.status = ? THEN 1 ELSE 0 END) as presents,
                SUM(CASE WHEN availabilities.status = ? THEN 1 ELSE 0 END) as absents,
                SUM(CASE WHEN availabilities.status = ? THEN 1 ELSE 0 END) as incertains,
                COUNT(DISTINCT CASE WHEN availabilities.status = ? THEN availabilities.brebis_id END) as venues", [
                Availabilitie::STATUS_PRESENT,
                Availabilitie::STATUS_ABSENT,
                Availabilitie::STATUS_UNCERTAIN,
                Availabilitie::STATUS_PRESENT,
            ])
            ->groupBy("b.$col")
            ->toBase()
            ->get()->keyBy('berger');

        $lignes = Utilisateur::where('role', 'berger')->pluck('id')
            ->map(function ($id) use ($brebis, $presences, $nbCultes, $periode, $debut, $fin) {
                $total = (int) ($brebis[$id]->total ?? 0);
                $presents = (int) ($presences[$id]->presents ?? 0);
                $possibles = $total * $nbCultes;

                return [
                    'berger_id' => $id,
                    'period_type' => $periode,
                    'period_start' => $debut->toDateString(),
                    'period_end' => $fin->toDateString(),
                    'total_brebis' => $total,
                    'new_brebis' => (int) ($brebis[$id]->nouvelles ?? 0),
                    'present_brebis' => (int) ($presences[$id]->venues ?? 0),
                    'services_count' => $nbCultes,
                    'presents_count' => $presents,
                    'absents_count' => (int) ($presences[$id]->absents ?? 0),
                    'uncertain_count' => (int) ($presences[$id]->incertains ?? 0),
                    'attendance_rate' => $possibles ? min(100, round($presents * 100 / $possibles, 2)) : 0,
                ];
            })
            ->sortByDesc('presents_count')
            ->values();

        // Même nombre de présences = même position
        $position = 0;
        $precedent = null;
        $lignes = $lignes->map(function ($l, $i) use (&$position, &$precedent) {
            if ($l['presents_count'] !== $precedent) {
                $position = $i + 1;
                $precedent = $l['presents_count'];
            }
            $l['position'] = $position;

            return $l;
        });

        // Retire ceux qui ne sont plus bergers
        Ranking::where('period_type', $periode)
            ->whereDate('period_start', $debut->toDateString())
            ->whereNotIn('berger_id', $lignes->pluck('berger_id'))
            ->delete();

        if ($lignes->isNotEmpty()) {
            Ranking::upsert($lignes->all(), ['berger_id', 'period_type', 'period_start'], [
                'period_end', 'total_brebis', 'new_brebis', 'present_brebis', 'services_count',
                'presents_count', 'absents_count', 'uncertain_count', 'attendance_rate', 'position',
            ]);
        }

        return [$periode, $debut->toDateString()];
    }
}
