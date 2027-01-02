<?php

namespace Database\Factories;

use App\Models\Availabilitie;
use App\Models\Brebis;
use App\Models\Sunday_service;
use App\Models\Utilisateur;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Availabilitie> */
class AvailabilitieFactory extends Factory
{
    protected $model = Availabilitie::class;

    public function definition(): array
    {
        $status = fake()->randomElement(Availabilitie::STATUSES);

        return [
            'brebis_id' => Brebis::query()->inRandomOrder()->value('id') ?? Brebis::factory(),
            'sunday_service_id' => Sunday_service::query()->inRandomOrder()->value('id') ?? Sunday_service::factory(),
            'status' => $status,
            'absence_reason' => $status === Availabilitie::STATUS_ABSENT
                ? fake()->randomElement(['Travail', 'Maladie', 'Déplacement', 'Empêchement familial'])
                : null,
            'updated_by' => Utilisateur::query()->inRandomOrder()->value('id'),
        ];
    }
}
