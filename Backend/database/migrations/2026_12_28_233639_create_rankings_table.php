<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rankings', function (Blueprint $table) {
            $table->id();

            $table->foreignId('berger_id')
                ->constrained('utilisateurs')
                ->cascadeOnDelete();

            // Période du classement
            $table->enum('period_type', ['jour', 'semaine', 'mois', 'annee', 'tout']);
            $table->date('period_start');
            $table->date('period_end');

            // Brebis
            $table->unsignedInteger('total_brebis')->default(0);
            $table->unsignedInteger('new_brebis')->default(0);
            $table->unsignedInteger('present_brebis')->default(0); // venues au moins une fois

            // Présences sur la période
            $table->unsignedInteger('services_count')->default(0);
            $table->unsignedInteger('presents_count')->default(0);
            $table->unsignedInteger('absents_count')->default(0);
            $table->unsignedInteger('uncertain_count')->default(0);

            // Résultat ("rank" est un mot réservé en MySQL, d'où "position")
            $table->decimal('attendance_rate', 5, 2)->default(0);
            $table->unsignedInteger('position')->nullable();

            $table->timestamps();

            // Une seule ligne par berger et par période
            $table->unique(['berger_id', 'period_type', 'period_start']);
            $table->index(['period_type', 'period_start', 'position']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rankings');
    }
};
