<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\Storage;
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
        'photo',
        'status',
        'role',
        'last_login_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    // Ajoute photo_url dans les réponses JSON
    protected $appends = ['photo_url'];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'last_login_at' => 'datetime',
        ];
    }

    // Adresse complète de la photo, ou null s'il n'y en a pas
    protected function photoUrl(): Attribute
    {
        return Attribute::get(function () {
            if (! $this->photo) {
                return null;
            }

            /** @var FilesystemAdapter $disque */
            $disque = Storage::disk('public');

            return $disque->url($this->photo);
        });
    }

    // Relations
    public function brebis(): HasMany
    {
        return $this->hasMany(Brebis::class, 'utilisateur_id');
    }

    public function goals(): HasMany
    {
        return $this->hasMany(Goal::class, 'utilisateur_id');
    }

    public function feedback(): HasOne
    {
        return $this->hasOne(Feedback::class, 'utilisateur_id');
    }

    // Départements dont cet utilisateur est responsable
    public function departments(): HasMany
    {
        return $this->hasMany(Department::class, 'responsable_id');
    }

    // Départements dont cet utilisateur est membre
    public function departmentMemberships(): HasMany
    {
        return $this->hasMany(Department_Member::class, 'utilisateur_id');
    }

    // Notifications reçues (remplace la relation fournie par Notifiable)
    public function notifications(): HasMany
    {
        return $this->hasMany(Notification::class, 'utilisateur_id')->latest();
    }

    public function unreadNotifications(): HasMany
    {
        return $this->notifications()->where('is_read', false);
    }

    public function readNotifications(): HasMany
    {
        return $this->notifications()->where('is_read', true);
    }

    // Notifications envoyées par cet utilisateur
    public function sentNotifications(): HasMany
    {
        return $this->hasMany(Notification::class, 'created_by');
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
