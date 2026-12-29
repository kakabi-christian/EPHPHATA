<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('brebis', function (Blueprint $table) {
            $table->id();
            $table->foreignId('utilisateur_id')
                ->constrained('utilisateurs')
                ->cascadeOnDelete();
            $table->string('nom', 150);
            $table->string('numero', 30)->index(); // détection/alerte doublon côté appli
            $table->string('adresse', 255)->nullable();
            $table->timestamps();

            $table->index(['utilisateur_id', 'nom']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('brebis');
    }
};
