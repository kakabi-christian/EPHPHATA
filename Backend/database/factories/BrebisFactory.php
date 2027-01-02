<?php

namespace Database\Factories;

use App\Models\Brebis;
use App\Models\Utilisateur;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Brebis> */
class BrebisFactory extends Factory
{
    protected $model = Brebis::class;

    public function definition(): array
    {
        return [
            'utilisateur_id' => Utilisateur::query()->where('role', 'berger')->inRandomOrder()->value('id')
                ?? Utilisateur::factory()->berger(),
            'nom' => fake()->name(),
            'numero' => fake()->unique()->numerify('+336########'),
            'adresse' => fake()->optional()->address(),
        ];
    }
}
