<?php

namespace Database\Factories;

use App\Models\Goal_sunday_service;
use App\Models\Sunday_service;
use App\Models\Utilisateur;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Goal_sunday_service> */
class GoalSundayServiceFactory extends Factory
{
    protected $model = Goal_sunday_service::class;

    public function definition(): array
    {
        $target = fake()->numberBetween(50, 150);
        $bergers = max(1, Utilisateur::query()->where('role', 'berger')->count());

        return [
            'sunday_service_id' => Sunday_service::query()->inRandomOrder()->value('id') ?? Sunday_service::factory(),
            'created_by' => Utilisateur::query()->where('role', 'admin')->value('id'),
            'target_count' => $target,
            'bergers_count' => $bergers,
            'count_per_berger' => (int) ceil($target / $bergers),
            'final_count' => null,
            'status' => 'in_progress',
        ];
    }
}
