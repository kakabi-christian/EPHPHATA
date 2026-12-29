<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class Department_Member_Request extends FormRequest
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
        $membre = $this->route('department_member'); // null à la création

        $compte = Rule::exists('utilisateurs', 'id');
        if (! $membre) {
            $compte->where('status', 'actif'); // on n'ajoute que des comptes actifs
        }

        return [
            'department_id'  => ['required', 'integer', Rule::exists('departmenets', 'id')],
            'utilisateur_id' => [
                'nullable', 'integer', $compte,
                // pas deux fois le même compte dans un département
                Rule::unique('departments_members', 'utilisateur_id')
                    ->where('department_id', $this->input('department_id'))
                    ->ignore($membre),
            ],
            'nom'       => ['required_without:utilisateur_id', 'nullable', 'string', 'max:200'],
            'telephone' => ['nullable', 'string', 'max:30'],
            'email'     => ['nullable', 'email', 'max:190'],
            'adresse'   => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'department_id.required'  => 'Choisissez un département.',
            'department_id.exists'    => 'Ce département n\'existe pas.',
            'utilisateur_id.exists'   => 'Cet utilisateur est introuvable ou inactif.',
            'utilisateur_id.unique'   => 'Cette personne est déjà membre de ce département.',
            'nom.required_without'    => 'Indiquez le nom du membre.',
            'email.email'             => 'L\'adresse e-mail n\'est pas valide.',
        ];
    }
}