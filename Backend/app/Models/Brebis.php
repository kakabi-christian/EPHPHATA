<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Brebis extends Model
{
    use HasFactory;

    protected $table = 'brebis';

    protected $fillable = [
        'utilisateur_id',
        'nom',
        'numero',
        'adresse',
    ];

    // Bergers / propriétaire de la fiche
    public function utilisateur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'utilisateur_id');
    }

    // Disponibilités / présences par dimanche
    public function availabilities(): HasMany
    {
        return $this->hasMany(Availabilitie::class, 'brebis_id');
    }

    // Traces WhatsApp Click to Chat
    public function whatsappMessages(): HasMany
    {
        return $this->hasMany(Whatsapp_message::class, 'brebis_id');
    }
}
