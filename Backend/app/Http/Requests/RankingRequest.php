<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RankingRequest extends FormRequest
{
    /**
     * Seul l'admin peut voir le classement.
     */
    public function authorize(): bool
    {
        return $this->user()?->role === 'admin';
    }

    /**
     * Filtres envoyés par l'interface.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'periode'      => ['nullable', Rule::in(['jour', 'semaine', 'mois', 'annee', 'tout'])],
            'date'         => ['nullable', 'date'],
            'search'       => ['nullable', 'string', 'max:100'],
            'presence'     => ['nullable', Rule::in(['avec', 'sans'])],
            'min_presents' => ['nullable', 'integer', 'min:0'],
            'max_presents' => ['nullable', 'integer', 'min:0'],
            'min_brebis'   => ['nullable', 'integer', 'min:0'],
            'tri'          => ['nullable', Rule::in([
                'position',
                'presents_count',  // toutes les présences (par défaut)
                'present_brebis',  // brebis venues au moins une fois
                'total_brebis',
                'new_brebis',
                'absents_count',
                'attendance_rate',
            ])],
            'direction'    => ['nullable', Rule::in(['asc', 'desc'])],
            'per_page'     => ['nullable', 'integer', 'min:1', 'max:100'],
            'page'         => ['nullable', 'integer', 'min:1'],
        ];
    }

    public function messages(): array
    {
        return [
            'periode.in' => 'La période choisie n’est pas valide.',
            'date.date'  => 'La date n’est pas valide.',
            'tri.in'     => 'Ce critère de classement n’existe pas.',
        ];
    }
}