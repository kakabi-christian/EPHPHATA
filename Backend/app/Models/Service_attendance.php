<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Service_attendance extends Model
{
    protected $table = 'service_attendances';

    protected $fillable = [
        'sunday_service_id',
        'counted_at',
        'present_count',
        'notes',
        'recorded_by',
    ];

    protected function casts(): array
    {
        return [
            'present_count' => 'integer',
        ];
    }

    // Le culte compté
    public function sundayService(): BelongsTo
    {
        return $this->belongsTo(Sunday_service::class, 'sunday_service_id');
    }

    // L'admin qui a saisi le chiffre
    public function auteur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'recorded_by');
    }
}
