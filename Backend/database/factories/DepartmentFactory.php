<?php

namespace Database\Factories;

use App\Models\Department;
use App\Models\Utilisateur;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Department> */
class DepartmentFactory extends Factory
{
    protected $model = Department::class;

    public function definition(): array
    {
        return [
            'nom' => fake()->unique()->randomElement(['Accueil', 'Louange', 'Intercession', 'Communication', 'Évangélisation', 'Logistique', 'Enseignement']) . ' ' . fake()->unique()->numberBetween(1, 9999),
            'intitule' => fake()->sentence(8),
            'responsable_id' => Utilisateur::query()->where('role', 'berger')->inRandomOrder()->value('id'),
        ];
    }
}
