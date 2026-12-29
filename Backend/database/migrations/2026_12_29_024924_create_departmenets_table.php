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
        Schema::create('departmenets', function (Blueprint $table) {
            $table->id();
            $table->string('nom', 100)->unique();
            $table->string('intitule', 255)->nullable();

            // Le responsable du département : un utilisateur
            $table->foreignId('responsable_id')
                ->nullable()
                ->constrained('utilisateurs')
                ->nullOnDelete();

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('departmenets');
    }
};
