<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Goal extends Model
{
    protected $fillable = [
        'utilisateur_id',
        'title',
        'period',
        'start_date',
        'end_date',
        'initial_count',
        'target_count',
        'final_count',
        'status',
        'notes',
    ];

    protected $casts = [
        'start_date'    => 'date',
        'end_date'      => 'date',
        'initial_count' => 'integer',
        'target_count'  => 'integer',
        'final_count'   => 'integer',
    ];

    // Le berger qui s'est fixé l'objectif
    public function utilisateur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'utilisateur_id');
    }
}