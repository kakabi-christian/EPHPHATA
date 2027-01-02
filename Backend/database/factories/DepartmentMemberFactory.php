<?php

namespace Database\Factories;

use App\Models\Department;
use App\Models\Department_Member;
use App\Models\Utilisateur;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Department_Member> */
class DepartmentMemberFactory extends Factory
{
    protected $model = Department_Member::class;

    public function definition(): array
    {
        $utilisateur = Utilisateur::query()->inRandomOrder()->first();

        return [
            'department_id' => Department::query()->inRandomOrder()->value('id') ?? Department::factory(),
            'utilisateur_id' => null,
            'nom' => fake()->name(),
            'telephone' => fake()->optional()->numerify('+336########'),
            'email' => fake()->optional()->safeEmail(),
            'adresse' => fake()->optional()->address(),
        ];
    }
}
