<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Department_Member extends Model
{
    // Nom exact de la table dans la migration
    protected $table = 'departments_members';

    protected $fillable = [
        'department_id',
        'utilisateur_id', // vide pour une personne sans compte
        'nom',
        'telephone',
        'email',
        'adresse',
    ];

    // Le département du membre
    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class, 'department_id');
    }

    // Le compte lié, s'il y en a un
    public function utilisateur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'utilisateur_id');
    }
}
