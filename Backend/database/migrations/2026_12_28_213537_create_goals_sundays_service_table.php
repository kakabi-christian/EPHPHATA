<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('goals_sundays_service', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sunday_service_id')->unique()
                ->constrained('sunday_services')->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()
                ->constrained('utilisateurs')->nullOnDelete();

            $table->unsignedInteger('target_count');
            $table->unsignedInteger('bergers_count');
            $table->unsignedInteger('count_per_berger');
            $table->unsignedInteger('final_count')->nullable();
            $table->enum('status', ['in_progress', 'achieved', 'not_achieved', 'cancelled'])
                ->default('in_progress');

            $table->timestamps();
        });
    }


    public function down(): void
    {
        Schema::dropIfExists('goals_sundays_service');
    }
};