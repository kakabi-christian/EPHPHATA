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
            ['email' => env('ADMIN_EMAIL', 'magalie@gmail.com')],
            [
                'nom' => env('ADMIN_NOM', 'Oyenie'),
                'prenom' => env('ADMIN_PRENOM', 'Magalie'),
                'numero' => env('ADMIN_NUMERO', '+33 658788448'),
                // Le cast 'hashed' sur Utilisateur hash automatiquement le mot de passe
                'password' => env('ADMIN_PASSWORD', 'password'),
                'role' => 'admin',
                'status' => 'actif',
            ]
        );
    }
}
