<?php

namespace Database\Seeders;

use App\Models\Utilisateur;
use Illuminate\Database\Seeder;

class UtilisateurSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        Utilisateur::updateOrCreate(
            ['email' => env('ADMIN_EMAIL', 'natchiakakou@yahoo.com')],
            [
                'nom' => env('ADMIN_NOM', 'Natchia'),
                'prenom' => env('ADMIN_PRENOM', 'Hobanel'),
                'numero' => env('ADMIN_NUMERO', '+33782517303'),
                // Le cast 'hashed' sur Utilisateur hash automatiquement le mot de passe
                'password' => env('ADMIN_PASSWORD', 'Davy1234#'),
                'role' => 'admin',
                'status' => 'actif',
            ]
        );
    }
}
