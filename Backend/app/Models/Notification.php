<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Notification extends Model
{
    protected $fillable = [
        'utilisateur_id',
        'created_by',
        'type',
        'title',
        'message',
        'is_broadcast',
        'is_read',
        'read_at',
    ];

    protected $casts = [
        'is_broadcast' => 'boolean',
        'is_read'      => 'boolean',
        'read_at'      => 'datetime',
    ];

    // Le destinataire
    public function utilisateur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'utilisateur_id');
    }

    // L'expéditeur (null pour une notification automatique)
    public function expediteur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'created_by');
    }

    public function scopeUnread(Builder $query): Builder
    {
        return $query->where('is_read', false);
    }

    public function markAsRead(): void
    {
        if (! $this->is_read) {
            $this->update(['is_read' => true, 'read_at' => now()]);
        }
    }
}