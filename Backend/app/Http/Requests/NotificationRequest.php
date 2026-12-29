<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class NotificationRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $isUpdate = $this->route('notification') !== null;
        $required = $isUpdate ? 'sometimes' : 'required';

        $rules = [
            'type' => [$required, Rule::in([
                'system', 'announcement', 'sunday_service', 'availability',
                'goal', 'sheep', 'prayer', 'event',
            ])],
            'title'   => [$required, 'string', 'max:150'],
            'message' => [$required, 'string', 'max:2000'],
        ];

        // Les destinataires se choisissent seulement à l'envoi
        if (! $isUpdate) {
            // true = envoyer à tout le monde
            $rules['is_broadcast'] = ['sometimes', 'boolean'];

            // La liste n'est obligatoire que si ce n'est pas pour tous
            $rules['utilisateur_ids'] = [
                Rule::requiredIf(! $this->boolean('is_broadcast')), 'array', 'min:1',
            ];
            $rules['utilisateur_ids.*'] = ['integer', 'distinct', 'exists:utilisateurs,id'];
        }

        return $rules;
    }

    public function messages(): array
    {
        return [
            'type.required'            => 'Choisissez un type de notification.',
            'title.required'           => 'Le titre est obligatoire.',
            'message.required'         => 'Le message est obligatoire.',
            'utilisateur_ids.required' => 'Choisissez au moins un destinataire, ou envoyez à tous.',
        ];
    }
}