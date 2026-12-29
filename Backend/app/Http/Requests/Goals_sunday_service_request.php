<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class Goals_sunday_service_request extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return (bool) $this->user()?->isAdmin();
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'sunday_service_id' => ['required', 'integer', 'exists:sunday_services,id'],
            'target_count'      => ['required', 'integer', 'min:1', 'max:100000'],
        ];
    }

    public function messages(): array
    {
        return [
            'sunday_service_id.required' => 'Choisissez un culte.',
            'sunday_service_id.exists'   => 'Ce culte n\'existe pas.',
            'target_count.required'      => 'Indiquez l\'objectif de personnes.',
            'target_count.integer'       => 'L\'objectif doit être un nombre entier.',
            'target_count.min'           => 'L\'objectif doit être d\'au moins 1 personne.',
            'target_count.max'           => 'L\'objectif est trop élevé.',
        ];
    }
}