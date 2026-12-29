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
        Schema::create('notifications', function (Blueprint $table) {
            $table->id();

            // Le destinataire
            $table->foreignId('utilisateur_id')
                ->constrained('utilisateurs')
                ->cascadeOnDelete();

            // L'expéditeur, vide pour une notification automatique
            $table->foreignId('created_by')
                ->nullable()
                ->constrained('utilisateurs')
                ->nullOnDelete();

            $table->enum('type', [
                'system',         // message de l'application
                'announcement',   // annonce de l'église
                'sunday_service', // culte du dimanche
                'availability',   // présences à pointer
                'goal',           // objectifs
                'sheep',          // brebis
                'prayer',         // prière
                'event',          // événement
            ])->default('system');

            $table->string('title', 150);
            $table->text('message');

            $table->boolean('is_broadcast')->default(false); // true = envoyée à tous
            $table->boolean('is_read')->default(false);
            $table->timestamp('read_at')->nullable();

            $table->timestamps();

            $table->index(['utilisateur_id', 'is_read', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('notifications');
    }
};
