<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Availabilitie extends Model
{
    use HasFactory;

    protected $table = 'availabilities';

    // Mêmes valeurs que l'enum de la migration
    public const STATUS_PENDING = 'pending';

    public const STATUS_PRESENT = 'present';

    public const STATUS_ABSENT = 'absent';

    public const STATUS_UNCERTAIN = 'uncertain';

    public const STATUSES = [
        self::STATUS_PENDING,
        self::STATUS_PRESENT,
        self::STATUS_ABSENT,
        self::STATUS_UNCERTAIN,
    ];

    protected $fillable = [
        'brebis_id',
        'sunday_service_id',
        'status',
        'absence_reason',
        'updated_by',
    ];

    // Statut par défaut d'une nouvelle réponse
    protected $attributes = [
        'status' => self::STATUS_PENDING,
    ];

    // La brebis concernée
    public function brebis(): BelongsTo
    {
        return $this->belongsTo(Brebis::class, 'brebis_id');
    }

    // Le culte concerné
    public function sundayService(): BelongsTo
    {
        return $this->belongsTo(Sunday_service::class, 'sunday_service_id');
    }

    // L'utilisateur (berger ou admin) qui a enregistré ou modifié la réponse
    public function updatedBy(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'updated_by');
    }
}
