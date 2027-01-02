<?php

namespace Database\Factories;

use App\Models\Service_attendance;
use App\Models\Sunday_service;
use App\Models\Utilisateur;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Service_attendance> */
class ServiceAttendanceFactory extends Factory
{
    protected $model = Service_attendance::class;

    public function definition(): array
    {
        return [
            'sunday_service_id' => Sunday_service::query()->inRandomOrder()->value('id') ?? Sunday_service::factory(),
            'counted_at' => fake()->randomElement(['10:00:00', '11:00:00', '12:00:00']),
            'present_count' => fake()->numberBetween(20, 180),
            'notes' => fake()->optional()->sentence(),
            'recorded_by' => Utilisateur::query()->where('role', 'admin')->value('id'),
        ];
    }
}
