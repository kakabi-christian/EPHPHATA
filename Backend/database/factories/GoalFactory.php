<?php

namespace Database\Factories;

use App\Models\Goal;
use App\Models\Utilisateur;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Goal> */
class GoalFactory extends Factory
{
    protected $model = Goal::class;

    public function definition(): array
    {
        $start = fake()->dateTimeBetween('-2 months', 'now');
        $end = (clone $start)->modify('+1 month');

        return [
            'utilisateur_id' => Utilisateur::query()->where('role', 'berger')->inRandomOrder()->value('id')
                ?? Utilisateur::factory()->berger(),
            'title' => fake()->randomElement(['Suivi des brebis', 'Nouvelles personnes à accueillir', 'Accompagnement spirituel']),
            'period' => 'month',
            'start_date' => $start->format('Y-m-d'),
            'end_date' => $end->format('Y-m-d'),
            'initial_count' => fake()->numberBetween(0, 20),
            'target_count' => fake()->numberBetween(5, 30),
            'final_count' => null,
            'status' => 'in_progress',
            'notes' => fake()->optional()->sentence(),
        ];
    }
}
