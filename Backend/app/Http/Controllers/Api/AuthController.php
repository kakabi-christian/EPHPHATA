<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AuthRequest;
use App\Models\Utilisateur;
use App\Services\MailService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    public function __construct(
        private readonly MailService $mailService
    ) {}

    /**
     * Connexion (email + mot de passe) -> token Sanctum.
     */
    public function login(AuthRequest $request): JsonResponse
    {
        $credentials = $request->validated();

        Log::info('[AuthController@login] Tentative de connexion', [
            'email' => $credentials['email'],
        ]);

        $utilisateur = Utilisateur::where('email', $credentials['email'])->first();

        if (! $utilisateur || ! Hash::check($credentials['password'], $utilisateur->password)) {
            Log::warning('[AuthController@login] Identifiants invalides', [
                'email' => $credentials['email'],
            ]);

            return response()->json([
                'message' => 'Identifiants invalides.',
            ], 401);
        }

        if ($utilisateur->status !== 'actif') {
            Log::warning('[AuthController@login] Compte non actif', [
                'utilisateur_id' => $utilisateur->id,
                'status' => $utilisateur->status,
            ]);

            return response()->json([
                'message' => 'Votre compte est ' . $utilisateur->status . '. Contactez l\'administrateur.',
            ], 403);
        }

        $utilisateur->update([
            'last_login_at' => now(),
        ]);

        $token = $utilisateur->createToken('ephphata-api')->plainTextToken;

        Log::info('[AuthController@login] Connexion réussie', [
            'utilisateur_id' => $utilisateur->id,
            'role' => $utilisateur->role,
        ]);

        return response()->json([
            'message' => 'Connexion réussie.',
            'token' => $token,
            'token_type' => 'Bearer',
            'user' => $utilisateur,
        ]);
    }

    /**
     * Déconnexion (révoque tous les tokens de l'utilisateur).
     */
    public function logout(Request $request): JsonResponse
    {
        /** @var Utilisateur $utilisateur */
        $utilisateur = $request->user();

        $utilisateur->tokens()->delete();

        Log::info('[AuthController@logout] Déconnexion', [
            'utilisateur_id' => $utilisateur->id,
        ]);

        return response()->json([
            'message' => 'Déconnexion réussie.',
        ]);
    }

    /**
     * Création d'un compte berger par l'admin + génération & envoi du mot de passe par mail.
     */
    public function register(AuthRequest $request): JsonResponse
    {
        /** @var Utilisateur|null $authUser */
        $authUser = $request->user();

        if (! $authUser || ! $authUser->isAdmin()) {
            return response()->json([
                'message' => 'Accès réservé à l\'administrateur.',
            ], 403);
        }

        $data = $request->validated();

        $motDePasseGenere = $this->generateTemporaryPassword();

        $utilisateur = Utilisateur::create([
            'nom' => $data['nom'],
            'prenom' => $data['prenom'],
            'email' => $data['email'],
            'numero' => $data['numero'] ?? null,
            'password' => $motDePasseGenere, // hashé auto via cast 'hashed'
            'role' => $data['role'] ?? 'berger',
            'status' => 'actif',
        ]);

        $loginUrl = rtrim((string) config('app.frontend_url', config('app.url')), '/') . '/login';
        $mailSent = $this->mailService->sendBergerCredentials(
            $utilisateur,
            $motDePasseGenere,
            $loginUrl
        );

        Log::info('[AuthController@register] Compte créé par admin', [
            'admin_id' => $authUser->id,
            'utilisateur_id' => $utilisateur->id,
            'mail_sent' => $mailSent,
        ]);

        return response()->json([
            'message' => $mailSent
                ? 'Compte créé et identifiants envoyés par e-mail.'
                : 'Compte créé, mais l\'envoi de l\'e-mail a échoué (vérifiez les logs).',
            'mail_sent' => $mailSent,
            'data' => $utilisateur,
        ], 201);
    }

    /**
     * Changement volontaire de mot de passe par l'utilisateur connecté.
     */
    public function changePassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        /** @var Utilisateur $utilisateur */
        $utilisateur = $request->user();

        if (! Hash::check($data['current_password'], $utilisateur->password)) {
            return response()->json([
                'message' => 'Le mot de passe actuel est incorrect.',
            ], 422);
        }

        $utilisateur->update([
            'password' => $data['password'],
        ]);

        $utilisateur->tokens()->delete();

        Log::info('[AuthController@changePassword] Mot de passe modifié', [
            'utilisateur_id' => $utilisateur->id,
        ]);

        return response()->json([
            'message' => 'Mot de passe mis à jour avec succès.',
        ]);
    }

    /**
     * Mot de passe oublié : génère un nouveau mot de passe temporaire et l'envoie par mail.
     */
    public function forgotPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:190'],
        ]);

        $utilisateur = Utilisateur::where('email', $data['email'])->first();

        if (! $utilisateur) {
            return response()->json([
                'message' => 'Si cet e-mail existe, un nouveau mot de passe a été envoyé.',
            ]);
        }

        if ($utilisateur->status !== 'actif') {
            return response()->json([
                'message' => 'Ce compte n\'est pas actif.',
            ], 403);
        }

        $nouveauMotDePasse = $this->generateTemporaryPassword();

        $utilisateur->update([
            'password' => $nouveauMotDePasse,
        ]);

        $utilisateur->tokens()->delete();

        $loginUrl = rtrim((string) config('app.frontend_url', config('app.url')), '/') . '/login';
        $mailSent = $this->mailService->sendBergerCredentials(
            $utilisateur,
            $nouveauMotDePasse,
            $loginUrl
        );

        Log::info('[AuthController@forgotPassword] Réinitialisation effectuée', [
            'utilisateur_id' => $utilisateur->id,
            'mail_sent' => $mailSent,
        ]);

        return response()->json([
            'message' => 'Si cet e-mail existe, un nouveau mot de passe a été envoyé.',
            'mail_sent' => $mailSent,
        ]);
    }

    /**
     * Générateur de mot de passe temporaire réutilisable.
     */
    /**
     * Générateur de mot de passe temporaire réutilisable (ex: EPHPHATA482915).
     */
    private function generateTemporaryPassword(int $length = 14): string
    {
        $prefix = 'EPHPHATA';
        $digitsCount = max(1, $length - strlen($prefix));

        $digits = '';
        for ($i = 0; $i < $digitsCount; $i++) {
            $digits .= (string) random_int(0, 9);
        }

        return $prefix . $digits;
    }
}