<?php

namespace App\Http\Requests;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;

class Sunday_Service_Request extends FormRequest
{
    /**
     * Seul l'administrateur peut créer ou modifier un culte du dimanche.
     */
    public function authorize(): bool
    {
        return (bool) $this->user()?->isAdmin();
    }

    /**
     * Un culte ajouté à la main n'est pas « généré automatiquement ».
     */
    protected function prepareForValidation(): void
    {
        if ($this->isMethod('post')) {
            $this->merge(['is_auto_generated' => false]);
        }
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        // En modification, seuls les champs envoyés sont validés
        $presence = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'service_date' => [
                'bail',
                $presence,
                'date_format:Y-m-d',
                function (string $attribute, mixed $value, Closure $fail): void {
                    if (! Carbon::parse($value)->isSunday()) {
                        $fail('La date choisie doit être un dimanche.');
                    }
                },
                Rule::unique('sunday_services', 'service_date')->ignore($this->route('sunday_service')),
            ],
            'start_time' => ['nullable', 'date_format:H:i,H:i:s'],
            'location' => ['sometimes', 'required', 'string', 'max:255'],
            'status' => ['sometimes', 'required', Rule::in(['scheduled', 'cancelled', 'completed'])],
            'is_auto_generated' => ['sometimes', 'boolean'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'service_date.required' => 'La date du culte est obligatoire.',
            'service_date.date_format' => 'La date doit être au format AAAA-MM-JJ.',
            'service_date.unique' => 'Un culte existe déjà pour ce dimanche.',
            'start_time.date_format' => 'L\'heure doit être au format HH:MM.',
            'location.required' => 'Le lieu ne peut pas être vide.',
            'location.max' => 'Le lieu ne doit pas dépasser 255 caractères.',
            'status.in' => 'Le statut doit être : programmé, annulé ou terminé.',
            'notes.max' => 'Les notes ne doivent pas dépasser 2000 caractères.',
        ];
    }
}
