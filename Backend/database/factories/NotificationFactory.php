<?php

namespace Database\Factories;

use App\Models\Notification;
use App\Models\Utilisateur;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Notification> */
class NotificationFactory extends Factory
{
    protected $model = Notification::class;

    public function definition(): array
    {
        $read = fake()->boolean(30);

        return [
            'utilisateur_id' => Utilisateur::query()->inRandomOrder()->value('id') ?? Utilisateur::factory(),
            'created_by' => Utilisateur::query()->where('role', 'admin')->value('id'),
            'type' => fake()->randomElement(['system', 'announcement', 'sunday_service', 'availability', 'goal', 'sheep', 'prayer', 'event']),
            'title' => fake()->randomElement(['Rappel du culte', 'Nouvelle annonce', 'Mise à jour des disponibilités', 'Information Ephphata']),
            'message' => fake()->sentence(12),
            'is_broadcast' => fake()->boolean(15),
            'is_read' => $read,
            'read_at' => $read ? fake()->dateTimeBetween('-1 month', 'now') : null,
        ];
    }
}
