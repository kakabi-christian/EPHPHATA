<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Whatsapp_message extends Model
{
    use HasFactory;

    protected $table = 'whatsapp_messages';

    protected $fillable = [
        'brebis_id',
        'utilisateur_id',
        'sunday_service_id',
        'phone_used',
        'message_body',
        'opened_at',
        'sent_confirmed',
        'confirmed_at',
    ];

    protected function casts(): array
    {
        return [
            'opened_at' => 'datetime',
            'sent_confirmed' => 'boolean',
            'confirmed_at' => 'datetime',
        ];
    }

    // La brebis contactée
    public function brebis(): BelongsTo
    {
        return $this->belongsTo(Brebis::class, 'brebis_id');
    }

    // Le berger / utilisateur qui a ouvert le lien WhatsApp
    public function utilisateur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'utilisateur_id');
    }

    // Le culte du dimanche associé (optionnel)
    public function sundayService(): BelongsTo
    {
        return $this->belongsTo(Sunday_service::class, 'sunday_service_id');
    }
}
