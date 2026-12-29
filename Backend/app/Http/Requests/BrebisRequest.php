<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class BrebisRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user() !== null; // le propriétaire est vérifié dans le contrôleur
    }

    /**
     * Retire les espaces, points et tirets du numéro (pour les doublons et WhatsApp).
     */
    protected function prepareForValidation(): void
    {
        if (is_string($this->numero)) {
            $this->merge([
                'numero' => preg_replace('/[\s.\-()]/', '', $this->numero),
            ]);
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'nom' => ['required', 'string', 'max:150'],
            'numero' => ['required', 'string', 'max:30', 'regex:/^\+?[0-9]{8,15}$/'],
            'adresse' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'nom.required' => 'Le nom est obligatoire.',
            'nom.max' => 'Le nom ne doit pas dépasser 150 caractères.',
            'numero.required' => 'Le numéro est obligatoire.',
            'numero.regex' => 'Le numéro doit contenir entre 8 et 15 chiffres.',
            'adresse.max' => 'L\'adresse ne doit pas dépasser 255 caractères.',
        ];
    }
}
