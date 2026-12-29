<?php

namespace App\Http\Requests;

use App\Models\Service_attendance;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class Service_attendance_Request extends FormRequest
{
    /**
     * Seul l'admin peut saisir ou modifier un effectif.
     */
    public function authorize(): bool
    {
        return (bool) $this->user()?->isAdmin();
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        // Comptage en cours de modification (null à la création)
        /** @var Service_attendance|null $comptage */
        $comptage = $this->route('service_attendance');

        $presence = $comptage ? 'sometimes' : 'required';
        $culteId = $this->input('sunday_service_id', $comptage?->sunday_service_id);

        return [
            'sunday_service_id' => [
                'bail', $presence, 'integer',
                Rule::exists('sunday_services', 'id')->whereNot('status', 'cancelled'),
            ],
            'counted_at' => [
                'bail', $presence, 'date_format:H:i',
                Rule::unique('service_attendances', 'counted_at')
                    ->where('sunday_service_id', $culteId)
                    ->ignore($comptage?->id),
            ],
            'present_count' => [$presence, 'integer', 'min:0', 'max:100000'],
            'notes' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'sunday_service_id.required' => 'Choisissez un culte.',
            'sunday_service_id.exists' => 'Ce culte n\'existe pas ou a été annulé.',
            'counted_at.required' => 'Indiquez l\'heure du comptage.',
            'counted_at.date_format' => 'L\'heure doit être au format HH:MM (ex. 10:30).',
            'counted_at.unique' => 'Un effectif est déjà saisi à cette heure pour ce culte.',
            'present_count.required' => 'Indiquez le nombre de personnes présentes.',
            'present_count.integer' => 'L\'effectif doit être un nombre entier.',
            'present_count.min' => 'L\'effectif ne peut pas être négatif.',
            'present_count.max' => 'L\'effectif saisi est trop grand.',
            'notes.max' => 'La note ne doit pas dépasser 255 caractères.',
        ];
    }
}
