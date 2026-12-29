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
        Schema::create('feedbacks', function (Blueprint $table) {
            $table->id();

            // Un seul avis par utilisateur, qu'il peut modifier
            $table->foreignId('utilisateur_id')
                ->unique()
                ->constrained('utilisateurs')
                ->cascadeOnDelete();

            $table->unsignedTinyInteger('rating'); // note de 1 à 5
            $table->text('comment')->nullable();

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('feedbacks');
    }
};
