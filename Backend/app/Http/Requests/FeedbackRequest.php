<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class FeedbackRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        // Tout utilisateur connecté peut noter l'application
        return $this->user() !== null;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'rating'  => ['required', 'integer', 'between:1,5'],
            'comment' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'rating.required' => 'Veuillez choisir une note.',
            'rating.integer'  => 'La note doit être un nombre entier.',
            'rating.between'  => 'La note doit être comprise entre 1 et 5.',
            'comment.max'     => 'Le commentaire ne doit pas dépasser 1000 caractères.',
        ];
    }
}