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
        Schema::create('goals', function (Blueprint $table) {
            $table->id();

            // Le berger qui se fixe l'objectif
            $table->foreignId('utilisateur_id')
                ->constrained('utilisateurs')
                ->cascadeOnDelete();
            $table->string('title', 150)->nullable();

            // Durée de l'objectif
            $table->enum('period', ['day', 'week', 'month', 'semester', 'custom'])->default('month');
            $table->date('start_date');
            $table->date('end_date');

            // Suivi
            $table->unsignedInteger('initial_count')->default(0); // brebis au moment de la création
            $table->unsignedInteger('target_count');              // brebis voulues à la fin
            $table->unsignedInteger('final_count')->nullable();   // brebis à la clôture
            $table->enum('status', ['in_progress', 'achieved', 'not_achieved', 'cancelled'])
                ->default('in_progress');

            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['utilisateur_id', 'status', 'end_date']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('goals');
    }
};
