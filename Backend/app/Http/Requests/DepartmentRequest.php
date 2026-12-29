<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DepartmentRequest extends FormRequest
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
            // ignore() : à la modification, le département peut garder son nom
            'nom' => ['required', 'string', 'max:100', Rule::unique('departmenets', 'nom')->ignore($this->route('department'))],
            'intitule' => ['nullable', 'string', 'max:255'],
            'responsable_id' => ['nullable', 'integer', Rule::exists('utilisateurs', 'id')->where('status', 'actif')],
        ];
    }

    public function messages(): array
    {
        return [
            'nom.required' => 'Le nom du département est obligatoire.',
            'nom.unique' => 'Un département porte déjà ce nom.',
            'nom.max' => 'Le nom ne doit pas dépasser 100 caractères.',
            'intitule.max' => 'L\'intitulé ne doit pas dépasser 255 caractères.',
            'responsable_id.exists' => 'Le responsable doit être un utilisateur actif.',
        ];
    }
}
