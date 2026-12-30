<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Utilisateur;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class UtilisateurController extends Controller
{
    /**
     * Liste paginée : GET /api/utilisateurs?page=1&per_page=10
     */
    public function index(Request $request): JsonResponse
    {
        $this->verifierAdmin($request);

        // Entre 1 et 100 résultats par page
        $parPage = max(1, min($request->integer('per_page', 10), 100));

        $utilisateurs = Utilisateur::orderBy('nom')
            ->orderBy('prenom')
            ->orderBy('id')
            ->paginate($parPage);

        return response()->json($utilisateurs);
    }

    /**
     * Recherche par id : GET /api/utilisateurs/{utilisateur}
     */
    public function show(Request $request, Utilisateur $utilisateur): JsonResponse
    {
        $this->verifierAdmin($request);

        return response()->json(['data' => $utilisateur]);
    }

    /**
     * Modification : PUT /api/utilisateurs/{utilisateur}
     */
    public function update(Request $request, Utilisateur $utilisateur): JsonResponse
    {
        $this->verifierAdmin($request);

        $data = $request->validate([
            'nom' => ['required', 'string', 'max:100'],
            'prenom' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:190', Rule::unique('utilisateurs', 'email')->ignore($utilisateur->id)],
            'numero' => ['nullable', 'string', 'max:30', Rule::unique('utilisateurs', 'numero')->ignore($utilisateur->id)],
            'role' => ['required', Rule::in(['admin', 'berger'])],
            'status' => ['required', Rule::in(['actif', 'inactif'])],
        ]);

        // Un admin ne peut pas se retirer lui-même ses droits
        if ($utilisateur->is($request->user()) && ($data['role'] !== 'admin' || $data['status'] !== 'actif')) {
            return response()->json([
                'message' => 'Vous ne pouvez pas retirer vos propres droits ni désactiver votre compte.',
            ], 422);
        }

        $utilisateur->update($data);

        // Compte désactivé : on coupe ses sessions
        if ($utilisateur->status !== 'actif') {
            $utilisateur->tokens()->delete();
        }

        Log::info('[UtilisateurController@update] Utilisateur modifié', [
            'admin_id' => $request->user()->id,
            'utilisateur_id' => $utilisateur->id,
            'champs' => array_keys($utilisateur->getChanges()),
        ]);

        return response()->json([
            'message' => 'Utilisateur mis à jour.',
            'data' => $utilisateur,
        ]);
    }

    /**
     * Ajout ou remplacement de la photo : POST /api/utilisateurs/{utilisateur}/photo
     * Autorisé à l'admin et à la personne elle-même.
     */
    public function uploadPhoto(Request $request, Utilisateur $utilisateur): JsonResponse
    {
        abort_unless(
            $request->user()->isAdmin() || $utilisateur->is($request->user()),
            403,
            'Vous ne pouvez pas modifier cette photo.'
        );

        $request->validate([
            'photo' => ['bail', 'required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'], // 2 Mo
        ], [
            'photo.required' => 'Choisissez une photo.',
            'photo.uploaded' => 'Photo trop lourde : 2 Mo maximum.',
            'photo.image' => 'Le fichier choisi n\'est pas une image.',
            'photo.mimes' => 'Format non accepté. Utilisez JPG, PNG ou WEBP.',
            'photo.max' => 'Photo trop lourde : 2 Mo maximum.',
        ]);

        $ancienne = $utilisateur->photo;
        $chemin = $request->file('photo')->store('photos', 'public');

        if (! $chemin) {
            return response()->json(['message' => 'Impossible d\'enregistrer la photo.'], 500);
        }

        $utilisateur->update(['photo' => $chemin]);

        // L'ancienne image ne sert plus
        if ($ancienne) {
            Storage::disk('public')->delete($ancienne);
        }

        Log::info('[UtilisateurController@uploadPhoto] Photo mise à jour', [
            'auteur_id' => $request->user()->id,
            'utilisateur_id' => $utilisateur->id,
        ]);

        return response()->json([
            'message' => 'Photo de profil mise à jour.',
            'data' => $utilisateur,
        ]);
    }

    /**
     * Retrait de la photo de profil : DELETE /api/utilisateurs/{utilisateur}/photo
     * Autorisé à l'admin et à la personne elle-même.
     */
    public function deletePhoto(Request $request, Utilisateur $utilisateur): JsonResponse
    {
        abort_unless(
            $request->user()->isAdmin() || $utilisateur->is($request->user()),
            403,
            'Vous ne pouvez pas supprimer cette photo.'
        );

        if ($utilisateur->photo) {
            Storage::disk('public')->delete($utilisateur->photo);
            $utilisateur->update(['photo' => null]);

            Log::info('[UtilisateurController@deletePhoto] Photo supprimée', [
                'auteur_id' => $request->user()->id,
                'utilisateur_id' => $utilisateur->id,
            ]);
        }

        return response()->json([
            'message' => 'Photo de profil retirée.',
            'data' => $utilisateur,
        ]);
    }

    /**
     * Suppression : DELETE /api/utilisateurs/{utilisateur}
     */
    public function destroy(Request $request, Utilisateur $utilisateur): JsonResponse
    {
        $this->verifierAdmin($request);

        if ($utilisateur->is($request->user())) {
            return response()->json([
                'message' => 'Vous ne pouvez pas supprimer votre propre compte.',
            ], 422);
        }

        try {
            $utilisateur->delete();
        } catch (QueryException $e) {
            Log::warning('[UtilisateurController@destroy] Suppression refusée', [
                'utilisateur_id' => $utilisateur->id,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'message' => 'Suppression impossible. Désactivez plutôt ce compte.',
            ], 409);
        }

        $utilisateur->tokens()->delete();

        if ($utilisateur->photo) {
            Storage::disk('public')->delete($utilisateur->photo);
        }

        Log::info('[UtilisateurController@destroy] Utilisateur supprimé', [
            'admin_id' => $request->user()->id,
            'utilisateur_id' => $utilisateur->id,
        ]);

        return response()->json(['message' => 'Utilisateur supprimé.']);
    }

    /**
     * Bloque toute personne qui n'est pas administrateur.
     */
    private function verifierAdmin(Request $request): void
    {
        abort_unless($request->user()?->isAdmin(), 403, 'Accès réservé à l\'administrateur.');
    }
}
