<?php

namespace Database\Factories;

use App\Models\Utilisateur;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

/** @extends Factory<Utilisateur> */
class UtilisateurFactory extends Factory
{
    protected $model = Utilisateur::class;

    public function definition(): array
    {
        return [
            'nom' => fake()->lastName(),
            'prenom' => fake()->firstName(),
            'email' => fake()->unique()->safeEmail(),
            'password' => Hash::make('password'),
            'numero' => fake()->unique()->numerify('+336########'),
            'photo' => null,
            'status' => fake()->randomElement(['actif', 'inactif', 'suspendu']),
            'role' => 'berger',
            'last_login_at' => fake()->optional()->dateTimeBetween('-2 months', 'now'),
        ];
    }

    public function admin(): static
    {
        return $this->state(fn () => ['role' => 'admin', 'status' => 'actif']);
    }

    public function berger(): static
    {
        return $this->state(fn () => ['role' => 'berger', 'status' => 'actif']);
    }
}
