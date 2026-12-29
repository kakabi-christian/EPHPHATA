<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AuthRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        if ($this->routeIs('auth.register') || $this->is('*/register')) {
            return [
                'nom' => ['required', 'string', 'max:100'],
                'prenom' => ['required', 'string', 'max:100'],
                'email' => ['required', 'email', 'max:190', Rule::unique('utilisateurs', 'email')],
                'numero' => ['nullable', 'string', 'max:30', Rule::unique('utilisateurs', 'numero')],
                'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'], // 2 Mo maximum
                'role' => ['nullable', Rule::in(['admin', 'berger'])],
            ];
        }

        return [
            'email' => ['required', 'email', 'max:190'],
            'password' => ['required', 'string'],
        ];
    }

    /**
     * Messages d'erreur personnalisés en français.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'nom.required' => 'Le nom est obligatoire.',
            'nom.max' => 'Le nom ne doit pas dépasser 100 caractères.',
            'prenom.required' => 'Le prénom est obligatoire.',
            'prenom.max' => 'Le prénom ne doit pas dépasser 100 caractères.',
            'email.required' => 'L\'adresse e-mail est obligatoire.',
            'email.email' => 'L\'adresse e-mail doit être valide.',
            'email.max' => 'L\'adresse e-mail ne doit pas dépasser 190 caractères.',
            'email.unique' => 'Cette adresse e-mail est déjà utilisée.',
            'numero.max' => 'Le numéro ne doit pas dépasser 30 caractères.',
            'numero.unique' => 'Ce numéro est déjà utilisé.',
            'photo.image' => 'La photo doit être une image.',
            'photo.mimes' => 'La photo doit être au format JPG, PNG ou WEBP.',
            'photo.max' => 'La photo ne doit pas dépasser 2 Mo.',
            'photo.uploaded' => 'L\'envoi de la photo a échoué (fichier trop lourd ?).',
            'role.in' => 'Le rôle doit être admin ou berger.',
            'password.required' => 'Le mot de passe est obligatoire.',
        ];
    }
}
