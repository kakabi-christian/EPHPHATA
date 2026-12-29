<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Sunday_service extends Model
{
    use HasFactory;

    protected $table = 'sunday_services';

    protected $fillable = [
        'service_date',
        'start_time',
        'location',
        'status',
        'is_auto_generated',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'service_date' => 'date',
            'is_auto_generated' => 'boolean',
        ];
    }

    // Disponibilités / présences liées à ce dimanche
    public function availabilities(): HasMany
    {
        return $this->hasMany(Availabilitie::class, 'sunday_service_id');
    }

    // Traces WhatsApp liées à ce dimanche (si renseigné)
    public function whatsappMessages(): HasMany
    {
        return $this->hasMany(Whatsapp_message::class, 'sunday_service_id');
    }

    // Comptages de l'effectif à différentes heures
    public function attendances(): HasMany
    {
        return $this->hasMany(Service_attendance::class, 'sunday_service_id')->orderBy('counted_at');
    }
}
