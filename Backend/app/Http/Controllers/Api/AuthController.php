<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AuthRequest;
use App\Models\Notification;
use App\Models\Utilisateur;
use App\Services\MailService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rules\Password;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithCustomValueBinder;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\DefaultValueBinder;
use Maatwebsite\Excel\Facades\Excel;
use PhpOffice\PhpSpreadsheet\Cell\Cell;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use Symfony\Component\HttpFoundation\Response;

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

        // Rappelle les objectifs proches de leur date (ne bloque jamais la connexion)
        rescue(fn () => app(GoalController::class)->envoyerRappels($utilisateur));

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

        // Notification de bienvenue (type 'system', conforme à l'enum de la migration)
        try {
            Notification::create([
                'utilisateur_id' => $utilisateur->id,
                'created_by' => $authUser->id,
                'type' => 'system',
                'title' => 'Bienvenue sur EPHPHATA',
                'message' => "Bonjour {$utilisateur->prenom}, votre compte {$utilisateur->role} est actif. Pensez à modifier votre mot de passe dès votre première connexion.",
                'is_broadcast' => false,
                'is_read' => false,
            ]);
        } catch (\Throwable $e) {
            Log::warning('[AuthController@register] Échec création notification de bienvenue', [
                'utilisateur_id' => $utilisateur->id,
                'error' => $e->getMessage(),
            ]);
        }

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
     * Mot de passe oublié : envoie un code OTP par mail (le mot de passe ne change pas).
     */
    public function forgotPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:190'],
        ]);

        $utilisateur = Utilisateur::where('email', $data['email'])->first();

        if ($utilisateur && $utilisateur->status === 'actif') {
            $code = (string) random_int(100000, 999999);

            DB::table('password_otps')->updateOrInsert(
                ['email' => $utilisateur->email],
                [
                    'code' => Hash::make($code),
                    'attempts' => 0,
                    'expires_at' => now()->addMinutes(10),
                ]
            );

            $mailSent = $this->mailService->sendPasswordOtp($utilisateur, $code, 10);

            Log::info('[AuthController@forgotPassword] Code OTP généré', [
                'utilisateur_id' => $utilisateur->id,
                'mail_sent' => $mailSent,
            ]);
        }

        // Même réponse dans tous les cas : on ne révèle pas qui est inscrit
        return response()->json([
            'message' => 'Si un compte actif existe, un code a été envoyé par e-mail.',
        ]);
    }

    /**
     * Vérifie le code OTP sans changer le mot de passe.
     */
    public function verifyOtp(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:190'],
            'code' => ['required', 'digits:6'],
        ]);

        $utilisateur = Utilisateur::where('email', $data['email'])->first();

        if (! $utilisateur || $utilisateur->status !== 'actif' || ! $this->codeValide($utilisateur->email, $data['code'])) {
            return response()->json([
                'message' => 'Code invalide ou expiré.',
            ], 422);
        }

        return response()->json([
            'message' => 'Code vérifié. Choisissez un nouveau mot de passe.',
        ]);
    }

    /**
     * Profil de l'utilisateur connecté (lecture seule).
     */
    public function profile(Request $request): JsonResponse
    {
        return response()->json([
            'data' => $request->user(),
        ]);
    }

    /**
     * L'admin exporte la liste des utilisateurs. GET /api/utilisateurs/export/{excel|pdf}
     * Filtres facultatifs : ?search=&role=admin|berger&status=actif|inactif
     */
    public function exporter(Request $request, string $format): Response
    {
        abort_unless($request->user()?->isAdmin(), 403, 'Accès réservé à l\'administrateur.');

        $filtres = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'role' => ['nullable', 'in:admin,berger'],
            'status' => ['nullable', 'in:actif,inactif'],
        ]);

        $lignes = $this->lignesUtilisateurs($filtres);

        Log::info('[AuthController@exporter] Export des utilisateurs', [
            'admin_id' => $request->user()->id,
            'format' => $format,
            'nombre' => $lignes->count(),
        ]);

        $nom = 'utilisateurs_' . now()->format('Y-m-d');

        if ($format === 'pdf') {
            return Pdf::loadView('exports.utilisateurs', ['lignes' => $lignes])
                ->setPaper('a4', 'landscape')
                ->download("{$nom}.pdf");
        }

        return Excel::download($this->feuilleExcel($lignes), "{$nom}.xlsx");
    }

    /**
     * Revérifie le code puis enregistre le nouveau mot de passe.
     */
    public function resetPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:190'],
            'code' => ['required', 'digits:6'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        $utilisateur = Utilisateur::where('email', $data['email'])->first();

        if (! $utilisateur || $utilisateur->status !== 'actif' || ! $this->codeValide($utilisateur->email, $data['code'])) {
            return response()->json([
                'message' => 'Code invalide ou expiré.',
            ], 422);
        }

        $utilisateur->update([
            'password' => $data['password'],
        ]);

        $utilisateur->tokens()->delete();
        DB::table('password_otps')->where('email', $utilisateur->email)->delete(); // usage unique

        Log::info('[AuthController@resetPassword] Mot de passe réinitialisé', [
            'utilisateur_id' => $utilisateur->id,
        ]);

        return response()->json([
            'message' => 'Mot de passe modifié. Connectez-vous.',
        ]);
    }

    /**
     * Lignes de l'export, filtrées. Le mot de passe n'est jamais lu.
     */
    private function lignesUtilisateurs(array $filtres): Collection
    {
        // Chaque mot doit être trouvé : "Jean Dupont" fonctionne aussi
        $mots = preg_split('/\s+/', trim((string) ($filtres['search'] ?? '')), -1, PREG_SPLIT_NO_EMPTY);

        return Utilisateur::query()
            ->select(['id', 'nom', 'prenom', 'email', 'numero', 'role', 'status', 'last_login_at', 'created_at'])
            ->when($filtres['role'] ?? null, fn ($q, $role) => $q->where('role', $role))
            ->when($filtres['status'] ?? null, fn ($q, $status) => $q->where('status', $status === 'actif' ? '=' : '!=', 'actif'))
            ->tap(function ($q) use ($mots) {
                foreach ($mots as $mot) {
                    $q->where(fn ($s) => $s->where('nom', 'like', "%{$mot}%")
                        ->orWhere('prenom', 'like', "%{$mot}%")
                        ->orWhere('email', 'like', "%{$mot}%")
                        ->orWhere('numero', 'like', "%{$mot}%"));
                }
            })
            ->orderBy('nom')
            ->orderBy('prenom')
            ->orderBy('id')
            ->get()
            ->map(fn (Utilisateur $u) => [
                $u->nom,
                $u->prenom,
                $u->email,
                $u->numero ?? '',
                ucfirst((string) $u->role),
                ucfirst((string) $u->status),
                $u->last_login_at ? Carbon::parse($u->last_login_at)->format('d/m/Y H:i') : 'Jamais',
                $u->created_at?->format('d/m/Y') ?? '',
            ]);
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
                return ['Nom', 'Prénom', 'E-mail', 'Numéro', 'Rôle', 'Statut', 'Dernière connexion', 'Inscrit le'];
            }

            public function bindValue(Cell $cell, $value)
            {
                $cell->setValueExplicit((string) $value, DataType::TYPE_STRING);

                return true;
            }
        };
    }

    /**
     * Code correct et non expiré ? (5 erreurs maximum)
     */
    private function codeValide(string $email, string $code): bool
    {
        $otp = DB::table('password_otps')->where('email', $email);

        $autorise = (clone $otp)
            ->where('attempts', '<', 5)
            ->where('expires_at', '>', now())
            ->increment('attempts');

        if (! $autorise || ! Hash::check($code, (string) (clone $otp)->value('code'))) {
            return false;
        }

        $otp->decrement('attempts'); // un code correct ne compte pas comme une erreur

        return true;
    }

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