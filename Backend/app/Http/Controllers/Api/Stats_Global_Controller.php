<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Availabilitie;
use App\Models\Brebis;
use App\Models\Department;
use App\Models\Feedback;
use App\Models\Goal;
use App\Models\Goal_sunday_service;
use App\Models\Notification;
use App\Models\Service_attendance;
use App\Models\Sunday_service;
use App\Models\Utilisateur;
use App\Models\Whatsapp_message;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class Stats_Global_Controller extends Controller
{
    private const SECTIONS = [
        'utilisateurs', 'brebis', 'presences', 'cultes', 'objectifs',
        'bergers', 'departements', 'communication', 'avis',
    ];

    private array $filtres = [];

    /**
     * Statistiques globales. GET /api/stats-global
     */
    public function index(Request $request): JsonResponse
    {
        $sections = $this->construire($request);

        return response()->json(['filtres' => $this->filtres, 'sections' => $sections]);
    }

    /**
     * Même contenu en PDF. GET /api/stats-global/export/pdf
     */
    public function exporter(Request $request): Response
    {
        $sections = $this->construire($request);

        $periode = 'Du ' . $this->jour($this->filtres['from'] ?? null, 'début')
            . ' au ' . $this->jour($this->filtres['to'] ?? null, 'aujourd\'hui et après');

        $berger = isset($this->filtres['berger_id']) ? Utilisateur::find($this->filtres['berger_id']) : null;

        return Pdf::loadView('exports.stats_global', compact('sections', 'periode', 'berger'))
            ->setPaper('a4', 'landscape')
            ->download('statistiques_' . now()->format('Y-m-d') . '.pdf');
    }

    private function construire(Request $request): array
    {
        abort_unless($request->user()?->isAdmin(), 403, 'Accès réservé à l\'administrateur.');

        $this->filtres = $request->validate([
            'from'          => ['nullable', 'date'],
            'to'            => ['nullable', 'date', 'after_or_equal:from'],
            'berger_id'     => ['nullable', 'integer', 'exists:utilisateurs,id'],
            'department_id' => ['nullable', 'integer', 'exists:departmenets,id'],
            'sections'      => ['nullable', 'array'],
            'sections.*'    => [Rule::in(self::SECTIONS)],
        ]);

        $resultat = [];
        foreach ($this->filtres['sections'] ?? self::SECTIONS as $nom) {
            $resultat[$nom] = $this->{$nom}();
        }

        return $resultat;
    }

    /* ---------- Sections ---------- */

    private function utilisateurs(): array
    {
        $q = Utilisateur::query();

        return $this->section('Utilisateurs', [
            'Total'                       => (clone $q)->count(),
            'Bergers actifs'              => (clone $q)->where('role', 'berger')->where('status', 'actif')->count(),
            'Administrateurs'             => (clone $q)->where('role', 'admin')->count(),
            'Comptes inactifs/suspendus'  => (clone $q)->where('status', '!=', 'actif')->count(),
            'Nouveaux sur la période'     => $this->periode(clone $q, 'created_at')->count(),
            'Dernière connexion sur la période' => $this->periode((clone $q)->whereNotNull('last_login_at'), 'last_login_at')->count(),
        ]);
    }

    private function brebis(): array
    {
        $q = $this->duBerger(Brebis::query(), 'utilisateur_id');

        return $this->section('Brebis', [
            'Total'                   => (clone $q)->count(),
            'Nouvelles sur la période' => $this->periode(clone $q, 'created_at')->count(),
            'Avec adresse'            => (clone $q)->whereNotNull('adresse')->where('adresse', '!=', '')->count(),
            'Numéros en doublon'      => (clone $q)->select('numero')->groupBy('numero')->havingRaw('COUNT(*) > 1')->get()->count(),
        ]);
    }

    private function presences(): array
    {
        $statuts = $this->pointages()->selectRaw('status, COUNT(*) as total')->groupBy('status')->pluck('total', 'status');
        $total = $statuts->sum();

        $motifs = $this->pointages()
            ->where('status', 'absent')->whereNotNull('absence_reason')
            ->selectRaw('absence_reason, COUNT(*) as total')
            ->groupBy('absence_reason')->orderByDesc('total')->limit(10)->get()
            ->map(fn ($m) => [$m->absence_reason, $m->total]);

        $absentes = $this->pointages()
            ->where('status', 'absent')
            ->selectRaw('brebis_id, COUNT(*) as total')
            ->groupBy('brebis_id')->orderByDesc('total')->limit(10)
            ->with('brebis.utilisateur')->get()
            ->map(fn ($a) => [
                $a->brebis?->nom, $a->brebis?->numero,
                trim($a->brebis?->utilisateur?->prenom . ' ' . $a->brebis?->utilisateur?->nom), $a->total,
            ]);

        return $this->section('Présences des brebis', [
            'Pointages'        => $total,
            'Présents'         => $statuts['present'] ?? 0,
            'Absents'          => $statuts['absent'] ?? 0,
            'Incertains'       => $statuts['uncertain'] ?? 0,
            'En attente'       => $statuts['pending'] ?? 0,
            'Taux de présence' => $total ? round(($statuts['present'] ?? 0) * 100 / $total, 1) . ' %' : '—',
        ], [
            $this->tableau('Motifs d\'absence', ['Motif', 'Nombre'], $motifs),
            $this->tableau('Brebis à relancer', ['Brebis', 'Téléphone', 'Berger', 'Absences'], $absentes),
        ]);
    }

    private function cultes(): array
    {
        $cultes = $this->requeteCultes()->orderByDesc('service_date')->get();
        $ids = $cultes->pluck('id');

        // Effectif d'un culte = son comptage le plus élevé
        $pics = Service_attendance::whereIn('sunday_service_id', $ids)
            ->selectRaw('sunday_service_id, MAX(present_count) as pic')
            ->groupBy('sunday_service_id')->pluck('pic', 'sunday_service_id');

        $presents = $this->pointages()->where('status', 'present')
            ->selectRaw('sunday_service_id, COUNT(*) as total')
            ->groupBy('sunday_service_id')->pluck('total', 'sunday_service_id');

        return $this->section('Cultes et effectifs', [
            'Cultes'                => $cultes->count(),
            'Terminés'              => $cultes->where('status', 'completed')->count(),
            'Programmés'            => $cultes->where('status', 'scheduled')->count(),
            'Annulés'               => $cultes->where('status', 'cancelled')->count(),
            'Record d\'effectif'    => $pics->max() ?? 0,
            'Effectif moyen (pic)'  => (int) round($pics->avg() ?? 0),
        ], [
            $this->tableau('Évolution par culte (52 derniers)', ['Date', 'Effectif compté', 'Brebis présentes'],
                $cultes->take(52)->map(fn ($c) => [
                    $c->service_date->format('d/m/Y'), $pics[$c->id] ?? '—', $presents[$c->id] ?? 0,
                ])),
        ]);
    }

    private function objectifs(): array
    {
        $cultes = Goal_sunday_service::with('sundayService')
            ->whereIn('sunday_service_id', $this->requeteCultes()->pluck('id'))
            ->get()->each->actualiserStatut();

        // Objectifs des bergers qui touchent la période
        $goals = $this->duBerger(Goal::query(), 'utilisateur_id')
            ->when($this->filtres['from'] ?? null, fn ($q, $v) => $q->whereDate('end_date', '>=', $v))
            ->when($this->filtres['to'] ?? null, fn ($q, $v) => $q->whereDate('start_date', '<=', $v))
            ->get();

        return $this->section('Objectifs', [
            'Objectifs de culte'          => $cultes->count(),
            'Cultes : atteints'           => $cultes->where('status', 'achieved')->count(),
            'Cultes : non atteints'       => $cultes->where('status', 'not_achieved')->count(),
            'Objectifs de bergers'        => $goals->count(),
            'Bergers : en cours'          => $goals->where('status', 'in_progress')->count(),
            'Bergers : atteints'          => $goals->where('status', 'achieved')->count(),
            'Bergers : non atteints'      => $goals->where('status', 'not_achieved')->count(),
        ], [
            $this->tableau('Objectifs par culte', ['Date', 'Objectif', 'Présents', 'Part par berger'],
                $cultes->sortByDesc(fn ($o) => $o->sundayService->service_date)->map(fn ($o) => [
                    $o->sundayService->service_date->format('d/m/Y'),
                    $o->target_count, $o->final_count ?? 0, $o->count_per_berger,
                ])),
        ]);
    }

    private function bergers(): array
    {
        $presents = $this->pointages()->where('status', 'present')
            ->join('brebis', 'brebis.id', '=', 'availabilities.brebis_id')
            ->selectRaw('brebis.utilisateur_id as berger_id, COUNT(*) as total')
            ->groupBy('brebis.utilisateur_id')->pluck('total', 'berger_id');

        $lignes = Utilisateur::where('role', 'berger')
            ->when($this->filtres['berger_id'] ?? null, fn ($q, $id) => $q->whereKey($id))
            ->withCount('brebis')->get()
            ->map(fn ($u) => [trim("{$u->prenom} {$u->nom}"), $u->brebis_count, (int) ($presents[$u->id] ?? 0)])
            ->sortByDesc(fn ($l) => $l[2]);

        return $this->section('Classement des bergers', [], [
            $this->tableau('Par présences sur la période', ['Berger', 'Brebis', 'Présences'], $lignes),
        ]);
    }

    private function departements(): array
    {
        $departements = Department::with('responsable')
            ->when($this->filtres['department_id'] ?? null, fn ($q, $id) => $q->whereKey($id))
            ->withCount([
                'members',
                'members as externes_count' => fn ($q) => $q->whereNull('utilisateur_id'),
            ])
            ->orderBy('nom')->get();

        return $this->section('Départements', [
            'Départements'      => $departements->count(),
            'Membres'           => $departements->sum('members_count'),
            'Membres externes'  => $departements->sum('externes_count'),
            'Sans responsable'  => $departements->whereNull('responsable_id')->count(),
        ], [
            $this->tableau('Détail', ['Département', 'Responsable', 'Membres', 'Externes'],
                $departements->map(fn ($d) => [
                    $d->nom,
                    trim($d->responsable?->prenom . ' ' . $d->responsable?->nom) ?: '—',
                    $d->members_count, $d->externes_count,
                ])),
        ]);
    }

    private function communication(): array
    {
        $wa = $this->periode($this->duBerger(Whatsapp_message::query(), 'utilisateur_id'), 'opened_at');
        $notifs = $this->periode($this->duBerger(Notification::query(), 'utilisateur_id'), 'created_at');

        $types = (clone $notifs)->selectRaw('type, COUNT(*) as total')->groupBy('type')->get()
            ->map(fn ($n) => [$n->type, $n->total]);

        return $this->section('Communication', [
            'WhatsApp ouverts'      => (clone $wa)->count(),
            'Envois confirmés'      => (clone $wa)->where('sent_confirmed', true)->count(),
            'Notifications envoyées' => (clone $notifs)->count(),
            'Notifications lues'    => (clone $notifs)->where('is_read', true)->count(),
        ], [$this->tableau('Notifications par type', ['Type', 'Nombre'], $types)]);
    }

    private function avis(): array
    {
        $avis = $this->periode($this->duBerger(Feedback::query(), 'utilisateur_id'), 'created_at')->get();

        return $this->section('Avis sur l\'application', [
            'Nombre d\'avis' => $avis->count(),
            'Note moyenne'   => $avis->count() ? round($avis->avg('rating'), 1) . ' / 5' : '—',
        ], [
            $this->tableau('Répartition', ['Note', 'Nombre'],
                collect([5, 4, 3, 2, 1])->map(fn ($n) => [$n, $avis->where('rating', $n)->count()])),
        ]);
    }

    /* ---------- Outils ---------- */

    private function periode($q, string $colonne)
    {
        return $q
            ->when($this->filtres['from'] ?? null, fn ($x, $v) => $x->whereDate($colonne, '>=', $v))
            ->when($this->filtres['to'] ?? null, fn ($x, $v) => $x->whereDate($colonne, '<=', $v));
    }

    private function duBerger($q, string $colonne)
    {
        return $q->when($this->filtres['berger_id'] ?? null, fn ($x, $id) => $x->where($colonne, $id));
    }

    private function requeteCultes()
    {
        return $this->periode(Sunday_service::query(), 'service_date');
    }

    // Pointages des cultes de la période (et du berger choisi)
    private function pointages()
    {
        return Availabilitie::query()
            ->whereIn('sunday_service_id', $this->requeteCultes()->select('id'))
            ->when($this->filtres['berger_id'] ?? null, fn ($q, $id) => $q->whereHas('brebis', fn ($b) => $b->where('utilisateur_id', $id)));
    }

    private function section(string $titre, array $chiffres, array $tableaux = []): array
    {
        return compact('titre', 'chiffres', 'tableaux');
    }

    private function tableau(string $titre, array $colonnes, $lignes): array
    {
        return ['titre' => $titre, 'colonnes' => $colonnes, 'lignes' => collect($lignes)->values()->all()];
    }

    private function jour(?string $date, string $defaut): string
    {
        return $date ? Carbon::parse($date)->format('d/m/Y') : $defaut;
    }
}