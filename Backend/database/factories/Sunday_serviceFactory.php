<?php

namespace Database\Factories;

use App\Models\Sunday_service;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Sunday_service> */
class Sunday_serviceFactory extends Factory
{
    protected $model = Sunday_service::class;

    public function definition(): array
    {
        return [
            'service_date' => fake()->unique()->dateTimeBetween('-6 months', '+6 months')->format('Y-m-d'),
            'start_time' => '10:00:00',
            'location' => '07 rue Ferdinand Lassalle, Limoges',
            'status' => fake()->randomElement(['scheduled', 'completed']),
            'is_auto_generated' => true,
            'notes' => fake()->optional()->sentence(),
        ];
    }
}