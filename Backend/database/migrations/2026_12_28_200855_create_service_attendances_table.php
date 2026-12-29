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
        Schema::create('service_attendances', function (Blueprint $table) {
            $table->id();

            // Le culte concerné
            $table->foreignId('sunday_service_id')
                ->constrained('sunday_services')
                ->cascadeOnDelete();

            $table->time('counted_at');               // heure du comptage
            $table->unsignedInteger('present_count'); // nombre de personnes présentes
            $table->string('notes', 255)->nullable();

            // L'admin qui a saisi le chiffre
            $table->foreignId('recorded_by')
                ->nullable()
                ->constrained('utilisateurs')
                ->nullOnDelete();

            $table->timestamps();

            // Un seul comptage par heure pour un même culte
            $table->unique(['sunday_service_id', 'counted_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('service_attendances');
    }
};
