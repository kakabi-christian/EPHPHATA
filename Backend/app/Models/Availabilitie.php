<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Availabilitie extends Model
{
    use HasFactory;

    protected $table = 'availabilities';

    protected $fillable = [
        'brebis_id',
        'sunday_service_id',
        'status',
        'absence_reason',
        'updated_by',
    ];

    // La brebis concernée
    public function brebis(): BelongsTo
    {
        return $this->belongsTo(Brebis::class, 'brebis_id');
    }

    // Le culte du dimanche concerné
    public function sundayService(): BelongsTo
    {
        return $this->belongsTo(Sunday_service::class, 'sunday_service_id');
    }

    // L'utilisateur (berger ou admin) qui a enregistré/modifié la réponse
    public function updatedBy(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'updated_by');
    }
}