<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\GoalRequest;
use App\Models\Goal;
use App\Models\Notification;
use App\Models\Utilisateur;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;

class GoalController extends Controller
{
    /**
     * Liste avec filtres, recherche, tri et pagination.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        abort_unless($user->isBerger() || $user->isAdmin(), 403);

        $filters = $request->validate([
            'search'         => ['nullable', 'string', 'max:100'],
            'status'         => ['nullable', Rule::in(['in_progress', 'achieved', 'not_achieved', 'cancelled'])],
            'period'         => ['nullable', Rule::in(['day', 'week', 'month', 'semester', 'custom'])],
            'from'           => ['nullable', 'date'],
            'to'             => ['nullable', 'date'],
            'overdue'        => ['nullable', 'boolean'],
            'utilisateur_id' => ['nullable', 'integer'],
            'sort'           => ['nullable', Rule::in(['start_date', 'end_date', 'target_count', 'created_at'])],
            'direction'      => ['nullable', Rule::in(['asc', 'desc'])],
            'per_page'       => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        // Envoie les rappels des objectifs proches de leur date
        $this->envoyerRappels($user);

        $goals = Goal::query()
            ->with('utilisateur:id,nom,prenom')
            // Le berger ne voit que ses objectifs
            ->when(! $user->isAdmin(), fn ($q) => $q->where('utilisateur_id', $user->id))
            // L'admin peut filtrer par berger
            ->when($user->isAdmin() && ! empty($filters['utilisateur_id']),
                fn ($q) => $q->where('utilisateur_id', $filters['utilisateur_id']))
            ->when($filters['search'] ?? null, function ($q, $search) {
                $like = '%' . addcslashes($search, '%_\\') . '%';

                $q->where(fn ($sub) => $sub
                    ->where('title', 'like', $like)
                    ->orWhere('notes', 'like', $like)
                    ->orWhereHas('utilisateur', fn ($u) => $u
                        ->where('nom', 'like', $like)
                        ->orWhere('prenom', 'like', $like)));
            })
            ->when($filters['status'] ?? null, fn ($q, $v) => $q->where('status', $v))
            ->when($filters['period'] ?? null, fn ($q, $v) => $q->where('period', $v))
            ->when($filters['from'] ?? null, fn ($q, $v) => $q->whereDate('start_date', '>=', $v))
            ->when($filters['to'] ?? null, fn ($q, $v) => $q->whereDate('end_date', '<=', $v))
            // Objectifs dont la date est passée mais pas encore vérifiés
            ->when($request->boolean('overdue'), fn ($q) => $q
                ->where('status', 'in_progress')
                ->whereDate('end_date', '<', today()))
            ->orderBy($filters['sort'] ?? 'end_date', $filters['direction'] ?? 'desc')
            ->paginate($filters['per_page'] ?? 15)
            ->withQueryString()
            ->through(fn (Goal $goal) => $this->withProgress($goal));

        return response()->json($goals);
    }

    public function store(GoalRequest $request)
    {
        $user = $request->user();

        $goal = $user->goals()->create([
            ...$request->validated(),
            'initial_count' => $user->brebis()->count(),
        ]);

        $goal->refresh();

        $this->notifier(
            $user->id,
            'Nouvel objectif enregistré',
            "{$goal->title} : atteindre {$goal->target_count} brebis avant le {$goal->end_date->format('d/m/Y')}."
        );

        return response()->json($this->withProgress($goal), 201);
    }

    public function show(Request $request, Goal $goal)
    {
        $this->checkAccess($request, $goal);

        return response()->json(
            $this->withProgress($goal->load('utilisateur:id,nom,prenom'))
        );
    }

    public function update(GoalRequest $request, Goal $goal)
    {
        abort_if($goal->status !== 'in_progress', 422, 'Cet objectif est déjà clôturé.');

        $goal->update($request->validated());

        return response()->json($this->withProgress($goal));
    }

    /**
     * Vérifie si l'objectif est atteint et le clôture si nécessaire.
     */
    public function verify(Request $request, Goal $goal)
    {
        $this->checkAccess($request, $goal);
        abort_if($goal->status !== 'in_progress', 422, 'Cet objectif est déjà clôturé.');

        $count = $this->countBrebis($goal);
        $achieved = $count >= $goal->target_count;
        $finished = $goal->end_date->copy()->endOfDay()->isPast();

        if ($achieved || $finished) {
            $goal->update([
                'status'      => $achieved ? 'achieved' : 'not_achieved',
                'final_count' => $count,
            ]);
        }

        return response()->json($this->withProgress($goal));
    }

    public function destroy(Request $request, Goal $goal)
    {
        $this->checkAccess($request, $goal);
        $goal->delete();

        return response()->noContent();
    }

    /**
     * Rappelle au berger ses objectifs qui finissent dans 3 jours ou moins.
     * Un seul rappel par jour et par objectif.
     */
    public function envoyerRappels(Utilisateur $utilisateur): void
    {
        $goals = $utilisateur->goals()
            ->where('status', 'in_progress')
            ->whereDate('end_date', '>=', today())
            ->whereDate('end_date', '<=', today()->addDays(3))
            ->get();

        foreach ($goals as $goal) {
            $nombre = $this->countBrebis($goal);

            if ($nombre >= $goal->target_count) {
                continue; // déjà atteint : rien à rappeler
            }

            $jours = (int) today()->diffInDays($goal->end_date->copy()->startOfDay(), false);
            $quand = match ($jours) {
                0 => "C'est aujourd'hui le dernier jour",
                1 => 'Il vous reste 1 jour',
                default => "Il vous reste {$jours} jours",
            };
            $manque = $goal->target_count - $nombre;
            $message = "{$quand} pour « {$goal->title} » : il manque {$manque} brebis.";

            $dejaEnvoye = Notification::where('utilisateur_id', $utilisateur->id)
                ->where('type', 'goal')
                ->where('message', $message)
                ->whereDate('created_at', today())
                ->exists();

            if (! $dejaEnvoye) {
                $this->notifier($utilisateur->id, 'Rappel de votre objectif', $message);
            }
        }
    }

    // Même principe que la notification de bienvenue dans AuthController
    private function notifier(int $utilisateurId, string $titre, string $message): void
    {
        try {
            Notification::create([
                'utilisateur_id' => $utilisateurId,
                'created_by' => null, // automatique
                'type' => 'goal',
                'title' => $titre,
                'message' => $message,
                'is_broadcast' => false,
                'is_read' => false,
            ]);
        } catch (\Throwable $e) {
            Log::warning('[GoalController] Échec création notification', [
                'utilisateur_id' => $utilisateurId,
                'error' => $e->getMessage(),
            ]);
        }
    }

    // Propriétaire ou admin uniquement
    private function checkAccess(Request $request, Goal $goal): void
    {
        $user = $request->user();

        abort_unless($user->isAdmin() || (int) $goal->utilisateur_id === (int) $user->id, 403);
    }

    // Brebis enregistrées jusqu'à la fin de l'objectif
    private function countBrebis(Goal $goal): int
    {
        return $goal->utilisateur->brebis()
            ->where('created_at', '<=', $goal->end_date->copy()->endOfDay())
            ->count();
    }

    // Ajoute les informations de progression à la réponse
    private function withProgress(Goal $goal): Goal
    {
        $current = $goal->final_count ?? $this->countBrebis($goal);

        $goal->setAttribute('current_count', $current);
        $goal->setAttribute('gained', $current - $goal->initial_count);
        $goal->setAttribute('remaining', max(0, $goal->target_count - $current));
        $goal->setAttribute('progress', min(100, (int) floor($current * 100 / max(1, $goal->target_count))));

        return $goal;
    }
}