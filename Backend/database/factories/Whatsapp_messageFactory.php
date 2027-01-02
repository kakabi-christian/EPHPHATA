<?php

namespace Database\Factories;

use App\Models\Brebis;
use App\Models\Sunday_service;
use App\Models\Utilisateur;
use App\Models\Whatsapp_message;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Whatsapp_message> */
class WhatsappMessageFactory extends Factory
{
    protected $model = Whatsapp_message::class;

    public function definition(): array
    {
        $brebis = Brebis::query()->inRandomOrder()->first();
        $utilisateurId = $brebis?->utilisateur_id
            ?? Utilisateur::query()->where('role', 'berger')->value('id');

        return [
            'brebis_id' => $brebis?->id ?? Brebis::factory(),
            'utilisateur_id' => $utilisateurId ?? Utilisateur::factory()->berger(),
            'sunday_service_id' => Sunday_service::query()->inRandomOrder()->value('id'),
            'phone_used' => $brebis?->numero ?? fake()->numerify('+336########'),
            'message_body' => fake()->randomElement([
                'Bonjour, comment allez-vous ? Nous serons heureux de vous retrouver au culte.',
                'Que Dieu vous bénisse. Avez-vous prévu de participer au culte de dimanche ?',
                'Bonjour, nous prenons de vos nouvelles et vous souhaitons une excellente semaine.',
            ]),
            'opened_at' => fake()->dateTimeBetween('-3 months', 'now'),
            'sent_confirmed' => fake()->boolean(70),
            'confirmed_at' => null,
        ];
    }
}
