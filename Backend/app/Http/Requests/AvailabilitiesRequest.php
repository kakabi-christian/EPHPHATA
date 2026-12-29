<?php

namespace App\Http\Requests;

use App\Models\Availabilitie;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AvailabilitiesRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Admin et bergers connectés
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        // Le motif n'a de sens que pour une absence
        if ($this->filled('status') && ! $this->isMethod('get') && $this->input('status') !== Availabilitie::STATUS_ABSENT) {
            $this->merge(['absence_reason' => null]);
        }
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        // Liste : filtres
        if ($this->isMethod('get')) {
            return [
                'sunday_service_id' => ['nullable', 'integer', 'exists:sunday_services,id'],
                'brebis_id' => ['nullable', 'integer', 'exists:brebis,id'],
                'status' => ['nullable', Rule::in(Availabilitie::STATUSES)],
                'search' => ['nullable', 'string', 'max:100'],
                'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            ];
        }

        // Création
        if ($this->isMethod('post')) {
            return [
                'brebis_id' => [
                    'required', 'integer', 'exists:brebis,id',
                    Rule::unique('availabilities', 'brebis_id')
                        ->where('sunday_service_id', $this->input('sunday_service_id')),
                ],
                'sunday_service_id' => ['required', 'integer', 'exists:sunday_services,id'],
                'status' => ['sometimes', 'required', Rule::in(Availabilitie::STATUSES)],
                'absence_reason' => ['nullable', 'string', 'max:255'],
            ];
        }

        // Modification : la brebis et le culte ne changent pas
        return [
            'brebis_id' => ['prohibited'],
            'sunday_service_id' => ['prohibited'],
            'status' => ['required', Rule::in(Availabilitie::STATUSES)],
            'absence_reason' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'brebis_id.required' => 'La brebis est obligatoire.',
            'brebis_id.unique' => 'Une réponse existe déjà pour cette brebis à ce culte.',
            'sunday_service_id.required' => 'Le culte est obligatoire.',
            'sunday_service_id.exists' => 'Ce culte n\'existe pas.',
            'status.required' => 'Le statut est obligatoire.',
            'status.in' => 'Le statut choisi n\'est pas valide.',
            'absence_reason.max' => 'Le motif ne doit pas dépasser 255 caractères.',
        ];
    }
}
