<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AvailabilitiesRequest;
use App\Models\Availabilitie;
use App\Models\Brebis;
use App\Models\Goal_sunday_service;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithCustomValueBinder;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\DefaultValueBinder;
use Maatwebsite\Excel\Facades\Excel;
use PhpOffice\PhpSpreadsheet\Cell\Cell;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use Symfony\Component\HttpFoundation\Response;

class AvailibilitiesController extends Controller
{
    // Relations renvoyées avec chaque disponibilité
    private const RELATIONS = ['brebis', 'sundayService', 'updatedBy'];

    /**
     * Liste paginée : l'admin voit tout, le berger uniquement ses brebis.
     * GET /api/availabilities?page=1&per_page=10
     */
    public function index(AvailabilitiesRequest $request): JsonResponse
    {
        $user = $request->user();

        return $this->listePaginee($request, $user->isAdmin() ? null : $user->id);
    }

    /**
     * Uniquement les disponibilités de mes brebis (même pour l'admin).
     * GET /api/mes-availabilities?page=1&per_page=10
     */
    public function mesDisponibilites(AvailabilitiesRequest $request): JsonResponse
    {
        return $this->listePaginee($request, $request->user()->id);
    }

    /**
     * Le berger exporte les disponibilités de ses brebis.
     * GET /api/mes-availabilities/export/{excel|pdf}
     */
    public function exporterMesDisponibilites(Request $request, string $format): Response
    {
        return $this->genererExport($request, $format, $request->user()->id);
    }

    /**
     * L'admin exporte toutes les disponibilités.
     * GET /api/availabilities/export/{excel|pdf}
     */
    public function exporter(Request $request, string $format): Response
    {
        abort_unless($request->user()->isAdmin(), 403, 'Accès réservé à l\'administrateur.');

        return $this->genererExport($request, $format);
    }

    /**
     * Enregistre la disponibilité d'une brebis pour un culte.
     */
    public function store(AvailabilitiesRequest $request): JsonResponse
    {
        $data = $request->validated();

        $this->verifierAcces($request, Brebis::findOrFail($data['brebis_id']));

        $availabilitie = Availabilitie::create($data + ['updated_by' => $request->user()->id]);

        $this->actualiserObjectifs($availabilitie->sunday_service_id);

        return response()->json([
            'message' => 'Disponibilité enregistrée avec succès.',
            'data' => $availabilitie->refresh()->load(self::RELATIONS),
        ], 201);
    }

    /**
     * Détail d'une disponibilité.
     */
    public function show(Request $request, Availabilitie $availabilitie): JsonResponse
    {
        $this->verifierAcces($request, $availabilitie->brebis);

        return response()->json(['data' => $availabilitie->load(self::RELATIONS)]);
    }

    /**
     * Modification du statut et du motif.
     */
    public function update(AvailabilitiesRequest $request, Availabilitie $availabilitie): JsonResponse
    {
        $this->verifierAcces($request, $availabilitie->brebis);

        $ancienCulte = $availabilitie->sunday_service_id;

        $availabilitie->update($request->validated() + ['updated_by' => $request->user()->id]);

        $this->actualiserObjectifs($ancienCulte, $availabilitie->sunday_service_id);

        return response()->json([
            'message' => 'Disponibilité mise à jour avec succès.',
            'data' => $availabilitie->load(self::RELATIONS),
        ]);
    }

    /**
     * Suppression d'une disponibilité.
     */
    public function destroy(Request $request, Availabilitie $availabilitie): JsonResponse
    {
        $this->verifierAcces($request, $availabilitie->brebis);

        $culte = $availabilitie->sunday_service_id;

        $availabilitie->delete();

        $this->actualiserObjectifs($culte);

        return response()->json(['message' => 'Disponibilité supprimée avec succès.']);
    }

    /**
     * Recompte les présents de l'objectif des cultes concernés (s'il y en a un).
     */
    private function actualiserObjectifs(int|string ...$cultes): void
    {
        Goal_sunday_service::with('sundayService')
            ->whereIn('sunday_service_id', $cultes)
            ->get()
            ->each->actualiserStatut();
    }

    /**
     * Liste filtrée et paginée, limitée à un berger si demandé.
     */
    private function listePaginee(AvailabilitiesRequest $request, ?int $bergerId = null): JsonResponse
    {
        $filtres = $request->validated();
        $query = $this->requeteFiltree($request, $bergerId);

        // Pagination : entre 1 et 100 résultats par page
        $parPage = max(1, min((int) ($filtres['per_page'] ?? 10), 100));

        return response()->json(
            $query->latest('id')
                ->paginate($parPage)
                ->withQueryString()
        );
    }

    /**
     * Prépare les lignes, garde une trace puis génère le fichier demandé.
     */
    private function genererExport(Request $request, string $format, ?int $bergerId = null): Response
    {
        $format = strtolower($format);
        abort_unless(in_array($format, ['excel', 'pdf'], true), 422, 'Format d\'export invalide.');

        $disponibilites = $this->requeteFiltree($request, $bergerId)
            ->orderByDesc('id')
            ->get();

        $lignes = $disponibilites->map(fn (Availabilitie $a) => [
            $a->brebis?->nom ?? '',
            $a->brebis?->numero ?? '',
            $a->sundayService?->titre ?? $a->sundayService?->nom ?? ('Culte #' . $a->sunday_service_id),
            $a->sundayService?->date_culte ?? '',
            $a->status ?? '',
            $a->motif ?? '',
            trim(($a->updatedBy?->prenom ?? '') . ' ' . ($a->updatedBy?->nom ?? '')),
            $a->updated_at?->format('d/m/Y H:i') ?? '',
        ]);

        $stats = [
            'total' => $disponibilites->count(),
            'present' => $disponibilites->where('status', 'present')->count(),
            'absent' => $disponibilites->where('status', 'absent')->count(),
            'incertain' => $disponibilites->where('status', 'incertain')->count(),
        ];

        $culteLabel = $disponibilites->first()?->sundayService?->titre
            ?? $disponibilites->first()?->sundayService?->nom
            ?? 'Tous les cultes';

        Log::info('[AvailibilitiesController] export', [
            'utilisateur_id' => $request->user()->id,
            'format' => $format,
            'portee' => $bergerId ? 'mes disponibilités' : 'toutes',
            'nombre' => $lignes->count(),
        ]);

        $nom = 'disponibilites_' . now()->format('Y-m-d');

        if ($format === 'pdf') {
            return Pdf::loadView('exports.availabilities', [
                'lignes' => $lignes,
                'stats' => $stats,
                'culteLabel' => $culteLabel,
                'portee' => $bergerId ? 'Mes brebis' : 'Toutes les brebis',
            ])
                ->setPaper('a4', 'landscape')
                ->download("{$nom}.pdf");
        }

        return Excel::download($this->feuilleExcel($lignes), "{$nom}.xlsx");
    }

    /**
     * Requête commune de filtrage (culte, brebis, statut, recherche, berger).
     */
    private function requeteFiltree(Request $request, ?int $bergerId = null)
    {
        $query = Availabilitie::query()->with(self::RELATIONS);

        if ($bergerId !== null) {
            $query->whereHas('brebis', fn ($q) => $q->where('utilisateur_id', $bergerId));
        }

        foreach (['sunday_service_id', 'brebis_id', 'status'] as $champ) {
            $valeur = $request->input($champ);
            if (! empty($valeur)) {
                $query->where($champ, $valeur);
            }
        }

        $recherche = trim((string) $request->input('search', ''));
        if ($recherche !== '') {
            $terme = '%' . addcslashes($recherche, '%_\\') . '%';
            $query->whereHas('brebis', fn ($q) => $q->where(
                fn ($sous) => $sous->where('nom', 'like', $terme)->orWhere('numero', 'like', $terme)
            ));
        }

        return $query;
    }

    /**
     * Feuille Excel : tout est écrit en texte (garde le 0 des numéros, bloque les formules).
     */
    private function feuilleExcel(Collection $lignes): object
    {
        return new class($lignes->all()) extends DefaultValueBinder implements FromArray, WithHeadings, ShouldAutoSize, WithCustomValueBinder
        {
            public function __construct(private array $lignes) {}

            public function array(): array
            {
                return $this->lignes;
            }

            public function headings(): array
            {
                return ['Brebis', 'Numéro', 'Culte', 'Date culte', 'Statut', 'Motif', 'Mis à jour par', 'Date MAJ'];
            }

            public function bindValue(Cell $cell, $value)
            {
                $cell->setValueExplicit((string) $value, DataType::TYPE_STRING);

                return true;
            }
        };
    }

    /**
     * Admin : accès à tout. Berger : uniquement ses brebis.
     */
    private function verifierAcces(Request $request, Brebis $brebis): void
    {
        $utilisateur = $request->user();

        abort_unless(
            $utilisateur->isAdmin() || $brebis->utilisateur?->is($utilisateur),
            403,
            'Cette brebis ne fait pas partie de votre liste.'
        );
    }
}