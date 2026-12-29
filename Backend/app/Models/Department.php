<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Department extends Model
{
    // Nom exact de la table dans la migration
    protected $table = 'departmenets';

    protected $fillable = [
        'nom',
        'intitule',
        'responsable_id',
    ];

    // L'utilisateur responsable du département
    public function responsable(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'responsable_id');
    }

    // Membres du département
    public function members(): HasMany
    {
        return $this->hasMany(Department_Member::class, 'department_id');
    }
}
