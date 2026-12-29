<?php

namespace App\Services;

class WhatsAppService
{
    /**
     * Construit un lien "Click to Chat". Rien n'est envoyé automatiquement.
     */
    public function lien(string $numero, string $message): ?string
    {
        $numero = $this->formatInternational($numero);

        return $numero
            ? 'https://wa.me/' . $numero . '?text=' . rawurlencode($message)
            : null;
    }

    /**
     * wa.me attend l'indicatif du pays, sans "+" ni "00".
     */
    private function formatInternational(string $numero): ?string
    {
        if (str_starts_with($numero, '+')) {
            return substr($numero, 1);
        }

        if (str_starts_with($numero, '00')) {
            return substr($numero, 2);
        }

        // Numéro français : 0612345678 -> 33612345678
        if (preg_match('/^0[1-9][0-9]{8}$/', $numero)) {
            return '33' . substr($numero, 1);
        }

        return null; // indicatif inconnu
    }
}