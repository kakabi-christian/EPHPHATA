<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('availabilities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('brebis_id')
                ->constrained('brebis')
                ->cascadeOnDelete();
            $table->foreignId('sunday_service_id')
                ->constrained('sunday_services')
                ->cascadeOnDelete();
            $table->enum('status', ['pending', 'present', 'absent', 'uncertain'])->default('pending');
            $table->string('absence_reason', 255)->nullable();
            $table->foreignId('updated_by')
                ->nullable()
                ->constrained('utilisateurs')
                ->nullOnDelete();
            $table->timestamps();

            $table->unique(['brebis_id', 'sunday_service_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('availabilities');
    }
};
