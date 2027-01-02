<?php

namespace Database\Factories;

use App\Models\Ranking;
use App\Models\Utilisateur;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Ranking> */
class RankingFactory extends Factory
{
    protected $model = Ranking::class;

    public function definition(): array
    {
        $total = fake()->numberBetween(5, 40);
        $present = fake()->numberBetween(0, $total);
        $services = fake()->numberBetween(1, 12);
        $presents = fake()->numberBetween(0, $services * $total);
        $absents = fake()->numberBetween(0, max(0, $services * $total - $presents));

        return [
            'berger_id' => Utilisateur::query()->where('role', 'berger')->inRandomOrder()->value('id')
                ?? Utilisateur::factory()->berger(),
            'period_type' => 'mois',
            'period_start' => now()->startOfMonth()->toDateString(),
            'period_end' => now()->endOfMonth()->toDateString(),
            'total_brebis' => $total,
            'new_brebis' => fake()->numberBetween(0, 5),
            'present_brebis' => $present,
            'services_count' => $services,
            'presents_count' => $presents,
            'absents_count' => $absents,
            'uncertain_count' => fake()->numberBetween(0, 10),
            'attendance_rate' => fake()->randomFloat(2, 0, 100),
            'position' => fake()->numberBetween(1, 20),
        ];
    }
}
