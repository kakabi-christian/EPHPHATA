<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('departments_members', function (Blueprint $table) {
            $table->id();

            $table->foreignId('department_id')
                ->constrained('departmenets') // nom actuel de ta table
                ->cascadeOnDelete();

            // Vide si le membre n'a pas de compte
            $table->foreignId('utilisateur_id')
                ->nullable()
                ->constrained('utilisateurs')
                ->nullOnDelete();

            $table->string('nom', 200); // nom complet
            $table->string('telephone', 30)->nullable();
            $table->string('email', 190)->nullable();
            $table->string('adresse', 255)->nullable();

            $table->timestamps();

            // Un utilisateur ne figure qu'une fois dans le même département
            $table->unique(['department_id', 'utilisateur_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('departments_members');
    }
};
