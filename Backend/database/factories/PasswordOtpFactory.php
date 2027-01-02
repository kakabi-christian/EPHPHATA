<?php

namespace Database\Factories;

use App\Models\PasswordOtp;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

/** @extends Factory<PasswordOtp> */
class PasswordOtpFactory extends Factory
{
    protected $model = PasswordOtp::class;

    public function definition(): array
    {
        return [
            'email' => fake()->unique()->safeEmail(),
            // La migration indique que le code stocké est haché.
            'code' => Hash::make((string) fake()->numberBetween(100000, 999999)),
            'attempts' => 0,
            'expires_at' => now()->addMinutes(10),
        ];
    }
}
