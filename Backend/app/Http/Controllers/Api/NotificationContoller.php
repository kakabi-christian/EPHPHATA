<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\NotificationRequest;
use App\Models\Notification;
use App\Models\Utilisateur;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class NotificationContoller extends Controller
{
    /**
     * Liste paginée. Par défaut : mes notifications.
     * L'admin peut demander ses envois (?box=sent) ou toutes les notifications (?box=all)
     */
    public function index(Request $request)
    {
        $user = $request->user();

        $filters = $request->validate([
            'box'      => ['nullable', 'in:inbox,all,sent'],
            'type'     => ['nullable', 'string', 'max:30'],
            'is_read'  => ['nullable', 'boolean'],
            'search'   => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $all = $user->isAdmin() && ($filters['box'] ?? null) === 'all';
        $sent = $user->isAdmin() && ($filters['box'] ?? null) === 'sent';

        $notifications = Notification::query()
            ->with(['expediteur:id,nom,prenom', 'utilisateur:id,nom,prenom'])
            ->when(! $all && ! $sent, fn ($q) => $q->where('utilisateur_id', $user->id))
            // Mes envois : une seule ligne par envoi, même s'il y a plusieurs destinataires
            ->when($sent, fn ($q) => $q
                ->where('created_by', $user->id)
                // Les messages de bienvenue sont automatiques, pas envoyés à la main
                ->whereNot(fn ($w) => $w->where('type', 'system')->where('title', 'Bienvenue sur EPHPHATA'))
                ->selectRaw('MIN(id) as id, MIN(utilisateur_id) as utilisateur_id, created_by, type, title, message, is_broadcast, created_at')
                ->selectRaw('COUNT(*) as destinataires, SUM(CASE WHEN is_read THEN 1 ELSE 0 END) as lues')
                ->groupBy('created_by', 'type', 'title', 'message', 'is_broadcast', 'created_at'))
            ->when($filters['type'] ?? null, fn ($q, $type) => $q->where('type', $type))
            ->when(! $sent && isset($filters['is_read']),
                fn ($q) => $q->where('is_read', $request->boolean('is_read')))
            ->when($filters['search'] ?? null, function ($q, $search) {
                $like = '%' . addcslashes($search, '%_\\') . '%';

                $q->where(fn ($sub) => $sub
                    ->where('title', 'like', $like)
                    ->orWhere('message', 'like', $like));
            })
            ->latest()
            ->orderByDesc('id')
            ->paginate($filters['per_page'] ?? 10)
            ->withQueryString();

        return response()->json($notifications);
    }

    /**
     * Envoi à tout le monde (is_broadcast) ou aux utilisateurs choisis, jamais à l'expéditeur.
     */
    public function store(NotificationRequest $request)
    {
        $data = $request->validated();
        $broadcast = $request->boolean('is_broadcast');

        $ids = $broadcast
            ? Utilisateur::whereKeyNot($request->user()->id)->pluck('id') // pas à soi-même
            : collect($data['utilisateur_ids'])
                ->reject(fn ($id) => (int) $id === (int) $request->user()->id) // pas à soi-même
                ->unique()
                ->values();

        if ($ids->isEmpty()) {
            return response()->json(['message' => 'Aucun destinataire.'], 422);
        }

        $now = now();

        $rows = $ids->map(fn ($id) => [
            'utilisateur_id' => $id,
            'created_by'     => $request->user()->id,
            'type'           => $data['type'],
            'title'          => $data['title'],
            'message'        => $data['message'],
            'is_broadcast'   => $broadcast,
            'is_read'        => false,
            'created_at'     => $now,
            'updated_at'     => $now,
        ]);

        // Tout est enregistré, ou rien
        DB::transaction(fn () => $rows->chunk(500)
            ->each(fn ($chunk) => Notification::insert($chunk->values()->all())));

        return response()->json([
            'message' => "Notification envoyée à {$rows->count()} personne(s).",
            'count'   => $rows->count(),
        ], 201);
    }

    public function show(Request $request, Notification $notification)
    {
        $this->checkAccess($request, $notification);

        // Ouvrir sa propre notification la marque comme lue
        if ($this->isRecipient($request, $notification)) {
            $notification->markAsRead();
        }

        return response()->json($notification->load('expediteur:id,nom,prenom'));
    }

    // Réservé à l'admin par NotificationRequest
    public function update(NotificationRequest $request, Notification $notification)
    {
        $data = $request->validated();

        // ?envoi=1 : on corrige le message chez tous les destinataires
        if ($this->tousLesExemplaires($request, $notification)) {
            DB::transaction(fn () => $this->memeEnvoi($notification)->get()->each->update($data));

            return response()->json($notification->refresh());
        }

        $notification->update($data);

        return response()->json($notification);
    }

    public function destroy(Request $request, Notification $notification)
    {
        $this->checkAccess($request, $notification);

        // ?envoi=1 : on retire le message chez tous les destinataires
        if ($this->tousLesExemplaires($request, $notification)) {
            $this->memeEnvoi($notification)->delete();
        } else {
            $notification->delete();
        }

        return response()->noContent();
    }

    public function markAsRead(Request $request, Notification $notification)
    {
        abort_unless($this->isRecipient($request, $notification), 403);
        $notification->markAsRead();

        return response()->json($notification);
    }

    public function markAllAsRead(Request $request)
    {
        $count = Notification::where('utilisateur_id', $request->user()->id)
            ->unread()
            ->update(['is_read' => true, 'read_at' => now()]);

        return response()->json(['updated' => $count]);
    }

    // Compteur léger pour la sidebar
    public function countUnread(Request $request)
    {
        $unread = Notification::where('utilisateur_id', $request->user()->id)
            ->unread()
            ->count();

        return response()->json(['unread' => $unread]);
    }

    // Tous les compteurs : total, lues, non lues, non lues par type
    public function counts(Request $request)
    {
        $mine = Notification::where('utilisateur_id', $request->user()->id);

        $total = (clone $mine)->count();
        $unread = (clone $mine)->unread()->count();
        $byType = (clone $mine)->unread()
            ->selectRaw('type, COUNT(*) as total')
            ->groupBy('type')
            ->pluck('total', 'type');

        return response()->json([
            'total'          => $total,
            'unread'         => $unread,
            'read'           => $total - $unread,
            'unread_by_type' => (object) $byType->all(),
        ]);
    }

    // Seul l'admin qui a envoyé le message peut agir sur tout l'envoi
    private function tousLesExemplaires(Request $request, Notification $notification): bool
    {
        return $request->boolean('envoi')
            && $request->user()->isAdmin()
            && (int) $notification->created_by === (int) $request->user()->id;
    }

    // Toutes les copies créées par le même envoi
    private function memeEnvoi(Notification $notification)
    {
        return Notification::query()
            ->where('created_by', $notification->created_by)
            ->where('type', $notification->type)
            ->where('title', $notification->title)
            ->where('message', $notification->message)
            ->where('is_broadcast', $notification->is_broadcast)
            ->where('created_at', $notification->created_at);
    }

    private function isRecipient(Request $request, Notification $notification): bool
    {
        return (int) $notification->utilisateur_id === (int) $request->user()->id;
    }

    // Destinataire ou admin
    private function checkAccess(Request $request, Notification $notification): void
    {
        abort_unless(
            $request->user()->isAdmin() || $this->isRecipient($request, $notification),
            403
        );
    }
}