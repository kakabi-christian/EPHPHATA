<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Ranking extends Model
{
    protected $fillable = [
        'berger_id',
        'period_type',
        'period_start',
        'period_end',
        'total_brebis',
        'new_brebis',
        'present_brebis',
        'services_count',
        'presents_count',
        'absents_count',
        'uncertain_count',
        'attendance_rate',
        'position',
    ];

    protected function casts(): array
    {
        return [
            'period_start'    => 'date:Y-m-d',
            'period_end'      => 'date:Y-m-d',
            'total_brebis'    => 'integer',
            'new_brebis'      => 'integer',
            'present_brebis'  => 'integer',
            'services_count'  => 'integer',
            'presents_count'  => 'integer',
            'absents_count'   => 'integer',
            'uncertain_count' => 'integer',
            'attendance_rate' => 'float',
            'position'        => 'integer',
        ];
    }

    // Le berger classé
    public function berger(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'berger_id');
    }

    // Classement d'une période, du 1er au dernier
    public function scopePeriode(Builder $query, string $type, string $debut): Builder
    {
        return $query->where('period_type', $type)
            ->whereDate('period_start', $debut)
            ->orderBy('position');
    }
}