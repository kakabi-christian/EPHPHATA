<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sunday_services', function (Blueprint $table) {
            $table->id();
            $table->date('service_date')->unique();
            $table->time('start_time')->nullable();
            $table->string('location', 255)->default('07 rue Ferdinand Lassalle, 75007 Paris, France');
            $table->enum('status', ['scheduled', 'cancelled', 'completed'])->default('scheduled');
            $table->boolean('is_auto_generated')->default(true);
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['status', 'service_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sunday_services');
    }
};
