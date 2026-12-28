<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\BrebisRequest;
use App\Models\Brebis;
use App\Services\WhatsAppService;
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

class BrebisController extends Controller
{
    public function __construct(
        private readonly WhatsAppService $whatsAppService
    ) {}

    /**
     * Toute la plateforme : réservé à l'admin. GET /api/brebis
     */
    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user()->isAdmin(), 403, 'Accès réservé à l\'administrateur.');

        return $this->listePaginee($request);
    }

    /**
     * Uniquement les brebis de la personne connectée. GET /api/mes-brebis
     */
    public function mesBrebis(Request $request): JsonResponse
    {
        return $this->listePaginee($request, $request->user()->id);
    }

    /**
     * Le berger exporte ses brebis. GET /api/mes-brebis/export/{excel|pdf}
     */
    public function exporterMesBrebis(Request $request, string $format): Response
    {
        return $this->genererExport($request, $format, $request->user()->id);
    }

    /**
     * L'admin exporte toutes les brebis. GET /api/brebis/export/{excel|pdf}
     */
    public function exporter(Request $request, string $format): Response
    {
        abort_unless($request->user()->isAdmin(), 403, 'Accès réservé à l\'administrateur.');

        return $this->genererExport($request, $format);
    }

    /**
     * Ajout d'une brebis, rattachée au berger connecté.
     */
    public function store(BrebisRequest $request): JsonResponse
    {
        $data = $request->validated();

        $doublon = Brebis::where('numero', $data['numero'])->exists();

        $brebis = Brebis::create($data + ['utilisateur_id' => $request->user()->id]);

        $this->tracer('création', $request, $brebis);

        return response()->json([
            'message' => $doublon ? 'Brebis ajoutée. Attention : ce numéro existe déjà.' : 'Brebis ajoutée.',
            'doublon' => $doublon,
            'data' => $brebis,
        ], 201);
    }

    /**
     * Détail d'une brebis.
     */
    public function show(Request $request, Brebis $brebis): JsonResponse
    {
        $this->verifierAcces($request, $brebis);

        return response()->json(['data' => $brebis->load('utilisateur:id,nom,prenom')]);
    }

    /**
     * Modification d'une fiche.
     */
    public function update(BrebisRequest $request, Brebis $brebis): JsonResponse
    {
        $this->verifierAcces($request, $brebis);

        $data = $request->validated();

        $doublon = Brebis::where('numero', $data['numero'])
            ->whereKeyNot($brebis->id)
            ->exists();

        $brebis->update($data);

        $this->tracer('modification', $request, $brebis);

        return response()->json([
            'message' => $doublon ? 'Fiche mise à jour. Attention : ce numéro existe déjà.' : 'Fiche mise à jour.',
            'doublon' => $doublon,
            'data' => $brebis,
        ]);
    }

    /**
     * Suppression d'une fiche.
     */
    public function destroy(Request $request, Brebis $brebis): JsonResponse
    {
        $this->verifierAcces($request, $brebis);

        $brebis->delete();

        $this->tracer('suppression', $request, $brebis);

        return response()->json(['message' => 'Brebis supprimée.']);
    }

    /**
     * Prépare le lien WhatsApp ; le berger appuie lui-même sur "Envoyer".
     */
    public function whatsapp(Request $request, Brebis $brebis): JsonResponse
    {
        $this->verifierAcces($request, $brebis);

        $data = $request->validate(['message' => ['nullable', 'string', 'max:1000']]);

        $message = $data['message'] ?? "Bonjour {$brebis->nom}, comment allez-vous ?";
        $url = $this->whatsAppService->lien($brebis->numero, $message);

        if (! $url) {
            return response()->json([
                'message' => 'Ajoutez l\'indicatif du pays au numéro (ex. +237...).',
            ], 422);
        }

        $this->tracer('message WhatsApp préparé', $request, $brebis);

        return response()->json(['url' => $url]);
    }

    /**
     * Liste paginée avec recherche, filtrée sur un berger si demandé.
     */
    private function listePaginee(Request $request, ?int $bergerId = null): JsonResponse
    {
        $parPage = max(1, min($request->integer('per_page', 10), 100));
        $recherche = trim((string) $request->query('search', ''));

        $brebis = Brebis::with('utilisateur:id,nom,prenom')
            ->when($bergerId !== null, fn ($q) => $q->where('utilisateur_id', $bergerId))
            ->when($recherche !== '', fn ($q) => $q->where(
                fn ($s) => $s->where('nom', 'like', "%{$recherche}%")
                    ->orWhere('numero', 'like', "%{$recherche}%")
            ))
            ->orderBy('nom')
            ->orderBy('id')
            ->paginate($parPage);

        return response()->json($brebis);
    }

    /**
     * Prépare les lignes, garde une trace puis génère le fichier demandé.
     */
    private function genererExport(Request $request, string $format, ?int $bergerId = null): Response
    {
        $lignes = Brebis::with('utilisateur:id,nom,prenom')
            ->when($bergerId !== null, fn ($q) => $q->where('utilisateur_id', $bergerId))
            ->orderBy('nom')
            ->orderBy('id')
            ->get()
            ->map(fn (Brebis $b) => [
                $b->nom,
                $b->numero,
                $b->adresse ?? '',
                trim($b->utilisateur?->prenom . ' ' . $b->utilisateur?->nom),
                $b->created_at?->format('d/m/Y') ?? '',
            ]);

        Log::info('[BrebisController] export', [
            'utilisateur_id' => $request->user()->id,
            'format' => $format,
            'portee' => $bergerId ? 'mes brebis' : 'toutes',
            'nombre' => $lignes->count(),
        ]);

        $nom = 'brebis_' . now()->format('Y-m-d');

        if ($format === 'pdf') {
            return Pdf::loadView('exports.brebis', ['lignes' => $lignes])
                ->setPaper('a4', 'landscape')
                ->download("{$nom}.pdf");
        }

        return Excel::download($this->feuilleExcel($lignes), "{$nom}.xlsx");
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
                return ['Nom', 'Numéro', 'Adresse', 'Berger', 'Ajoutée le'];
            }

            public function bindValue(Cell $cell, $value)
            {
                $cell->setValueExplicit((string) $value, DataType::TYPE_STRING);

                return true;
            }
        };
    }

    private function verifierAcces(Request $request, Brebis $brebis): void
    {
        $user = $request->user();

        abort_unless($user->isAdmin() || $brebis->utilisateur_id === $user->id, 403, 'Accès refusé.');
    }

    private function tracer(string $action, Request $request, Brebis $brebis): void
    {
        Log::info("[BrebisController] {$action}", [
            'utilisateur_id' => $request->user()->id,
            'brebis_id' => $brebis->id,
        ]);
    }
}