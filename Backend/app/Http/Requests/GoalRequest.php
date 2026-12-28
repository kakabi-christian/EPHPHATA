<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class GoalRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $user = $this->user();

        if (! $user || ! $user->isBerger()) {
            return false;
        }

        // En modification, l'objectif doit appartenir au berger connecté
        $goal = $this->route('goal');

        return ! $goal || (int) $goal->utilisateur_id === (int) $user->id;
    }

    /**
     * En modification partielle, on complète la date manquante
     * pour pouvoir comparer les deux dates.
     */
    protected function prepareForValidation(): void
    {
        $goal = $this->route('goal');

        if ($goal) {
            $this->mergeIfMissing([
                'start_date' => $goal->start_date->toDateString(),
                'end_date'   => $goal->end_date->toDateString(),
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
        $isUpdate = $this->route('goal') !== null;
        $required = $isUpdate ? 'sometimes' : 'required';

        $rules = [
            'title'        => ['nullable', 'string', 'max:150'],
            'period'       => ['sometimes', Rule::in(['day', 'week', 'month', 'semester', 'custom'])],
            'start_date'   => ['required', 'date'],
            'end_date'     => ['required', 'date', 'after_or_equal:start_date'],
            'target_count' => [$required, 'integer', 'min:1'],
            'notes'        => ['nullable', 'string', 'max:2000'],
        ];

        // Le berger peut seulement annuler un objectif
        if ($isUpdate) {
            $rules['status'] = ['sometimes', Rule::in(['cancelled'])];
        }

        return $rules;
    }
}