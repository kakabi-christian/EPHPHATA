<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Utilisateur extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $table = 'utilisateurs';

    protected $fillable = [
        'nom',
        'prenom',
        'email',
        'password',
        'numero',
        'status',
        'role',
        'last_login_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'last_login_at' => 'datetime',
        ];
    }

    // Relations
    public function brebis(): HasMany
    {
        return $this->hasMany(Brebis::class, 'utilisateur_id');
    }

    public function availabilitiesUpdated(): HasMany
    {
        return $this->hasMany(Availabilitie::class, 'updated_by');
    }

    public function whatsappMessages(): HasMany
    {
        return $this->hasMany(Whatsapp_message::class, 'utilisateur_id');
    }

    // Helpers pratiques pour les rôles
    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    public function isBerger(): bool
    {
        return $this->role === 'berger';
    }
}