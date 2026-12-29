<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('whatsapp_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('brebis_id')
                ->constrained('brebis')
                ->cascadeOnDelete();
            $table->foreignId('utilisateur_id')
                ->constrained('utilisateurs')
                ->cascadeOnDelete();
            $table->foreignId('sunday_service_id')
                ->nullable()
                ->constrained('sunday_services')
                ->nullOnDelete();
            $table->string('phone_used', 30);
            $table->text('message_body');
            $table->timestamp('opened_at')->useCurrent();
            $table->boolean('sent_confirmed')->nullable();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamps();

            $table->index(['utilisateur_id', 'opened_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('whatsapp_messages');
    }
};
