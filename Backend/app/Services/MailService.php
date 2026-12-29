<?php

namespace App\Services;

use App\Mail\BergerCompteCreeMail;
use App\Mail\ResetPasswordMail;
use App\Models\Utilisateur;
use Illuminate\Mail\Mailable;
use Illuminate\Support\Facades\Log;
use App\Mail\ForgotPasswordMail;
use Illuminate\Support\Facades\Mail;
use Throwable;

class MailService
{
    /**
     * Envoie les identifiants temporaires à un berger créé par l'admin.
     */
    public function sendBergerCredentials(
        Utilisateur $berger,
        string $motDePasseTemporaire,
        string $loginUrl
    ): bool {
        $mailable = new BergerCompteCreeMail($berger, $motDePasseTemporaire, $loginUrl);

        return $this->send($berger->email, $mailable, 'berger_credentials', [
            'utilisateur_id' => $berger->id,
        ]);
    }

    /**
     * Envoie le lien ou code de réinitialisation de mot de passe.
     */
    public function sendPasswordReset(
        Utilisateur $utilisateur,
        string $resetUrl,
        int $expiresInMinutes = 60
    ): bool {
        $mailable = new ResetPasswordMail($utilisateur, $resetUrl, $expiresInMinutes);

        return $this->send($utilisateur->email, $mailable, 'password_reset', [
            'utilisateur_id' => $utilisateur->id,
        ]);
    }

     /**
     * Envoie le code OTP pour le mot de passe oublié.
     */
    public function sendPasswordOtp(
        Utilisateur $utilisateur,
        string $code,
        int $expiresInMinutes = 10
    ): bool {
        $mailable = new ForgotPasswordMail($utilisateur, $code, $expiresInMinutes);

        return $this->send($utilisateur->email, $mailable, 'password_otp', [
            'utilisateur_id' => $utilisateur->id,
        ]);
    }

    /**
     * Méthode générique d'envoi avec journalisation et gestion d'échec.
     */
    public function send(string $to, Mailable $mailable, string $type, array $context = []): bool
    {
        Log::info('[MailService] Tentative d\'envoi d\'e-mail', [
            'type' => $type,
            'to' => $to,
            'mailer' => config('mail.default'),
            'context' => $context,
        ]);

        try {
            Mail::to($to)->send($mailable);

            Log::info('[MailService] E-mail envoyé avec succès', [
                'type' => $type,
                'to' => $to,
                'context' => $context,
            ]);

            return true;
        } catch (Throwable $e) {
            Log::error('[MailService] Échec de l\'envoi d\'e-mail', [
                'type' => $type,
                'to' => $to,
                'context' => $context,
                'error' => $e->getMessage(),
            ]);

            return false;
        }
    }
}