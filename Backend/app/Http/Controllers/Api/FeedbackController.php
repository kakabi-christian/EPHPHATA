<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\FeedbackRequest;
use App\Models\Feedback;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

class FeedbackController extends Controller
{
    /**
     * Liste paginée : l'admin voit tous les avis, les autres seulement le leur.
     */
    public function index(Request $request)
    {
        $user = $request->user();

        $filters = $request->validate([
            'rating'   => ['nullable', 'integer', 'between:1,5'],
            'search'   => ['nullable', 'string', 'max:100'],
            'mine'     => ['nullable', 'boolean'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $feedbacks = $this->requeteFiltree($request, $filters)
            ->latest('updated_at')
            ->paginate($filters['per_page'] ?? 10)
            ->withQueryString();

        return response()->json($feedbacks);
    }

    /**
     * Exporte les avis au format PDF (l'admin exporte tout, les autres uniquement le leur).
     * GET /api/feedbacks/export/pdf?rating=&search=&mine=
     */
    public function exportPdf(Request $request): Response
    {
        $filters = $request->validate([
            'rating' => ['nullable', 'integer', 'between:1,5'],
            'search' => ['nullable', 'string', 'max:100'],
            'mine'   => ['nullable', 'boolean'],
        ]);

        $lignes = $this->lignesExport($request, $filters);

        Log::info('[FeedbackController@exportPdf] Export PDF des avis', [
            'utilisateur_id' => $request->user()->id,
            'is_admin'       => $request->user()->isAdmin(),
            'nombre'         => $lignes->count(),
            'filters'        => $filters,
        ]);

        $moyenne = $lignes->isNotEmpty()
            ? round((float) $lignes->avg('rating'), 1)
            : 0.0;

        $nom = 'feedbacks_' . now()->format('Y-m-d');

        return Pdf::loadView('exports.feedbacks', [
            'lignes'   => $lignes,
            'moyenne'  => $moyenne,
            'filtres'  => $filters,
            'portee'   => (! $request->user()->isAdmin() || $request->boolean('mine'))
                ? 'Mes avis'
                : 'Tous les avis',
        ])
            ->setPaper('a4', 'portrait')
            ->download("{$nom}.pdf");
    }

    /**
     * Crée l'avis, ou met à jour celui qui existe déjà.
     */
    public function store(FeedbackRequest $request)
    {
        $feedback = Feedback::updateOrCreate(
            ['utilisateur_id' => $request->user()->id],
            $request->validated()
        );

        return response()->json($feedback, $feedback->wasRecentlyCreated ? 201 : 200);
    }

    public function show(Request $request, Feedback $feedback)
    {
        $this->checkAccess($request, $feedback);

        return response()->json($feedback->load('utilisateur:id,nom,prenom'));
    }

    public function update(FeedbackRequest $request, Feedback $feedback)
    {
        // Seul l'auteur peut modifier son avis, même pas l'admin
        abort_unless((int) $feedback->utilisateur_id === (int) $request->user()->id, 403);

        $feedback->update($request->validated());

        return response()->json($feedback);
    }

    public function destroy(Request $request, Feedback $feedback)
    {
        $this->checkAccess($request, $feedback);
        $feedback->delete();

        return response()->noContent();
    }

    // Auteur ou admin uniquement
    private function checkAccess(Request $request, Feedback $feedback): void
    {
        $user = $request->user();

        abort_unless($user->isAdmin() || (int) $feedback->utilisateur_id === (int) $user->id, 403);
    }

    private function requeteFiltree(Request $request, array $filters)
    {
        $user = $request->user();

        return Feedback::query()
            ->with('utilisateur:id,nom,prenom')
            // Un non-admin, ou "mine=1", ne renvoie que son propre avis
            ->when(! $user->isAdmin() || $request->boolean('mine'),
                fn ($q) => $q->where('utilisateur_id', $user->id))
            ->when($filters['rating'] ?? null, fn ($q, $rating) => $q->where('rating', $rating))
            ->when($filters['search'] ?? null, function ($q, $search) {
                $like = '%' . addcslashes($search, '%_\\') . '%';

                $q->where(fn ($sub) => $sub
                    ->where('comment', 'like', $like)
                    ->orWhereHas('utilisateur', fn ($u) => $u
                        ->where('nom', 'like', $like)
                        ->orWhere('prenom', 'like', $like)));
            });
    }

    private function lignesExport(Request $request, array $filters): Collection
    {
        return $this->requeteFiltree($request, $filters)
            ->latest('updated_at')
            ->get()
            ->map(function (Feedback $feedback) {
                $nomComplet = $feedback->utilisateur
                    ? trim("{$feedback->utilisateur->prenom} {$feedback->utilisateur->nom}")
                    : 'Utilisateur supprimé';

                return [
                    'personne'   => $nomComplet !== '' ? $nomComplet : 'Utilisateur supprimé',
                    'rating'     => (int) $feedback->rating,
                    'comment'    => $feedback->comment ?: 'Aucun commentaire',
                    'updated_at' => $feedback->updated_at?->format('d/m/Y H:i') ?? '',
                ];
            });
    }
}