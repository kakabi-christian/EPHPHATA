<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('utilisateurs', function (Blueprint $table) {
            $table->id();
            $table->string('nom', 100);
            $table->string('prenom', 100);
            $table->string('email', 190)->unique();
            $table->string('password');
            $table->string('numero', 30)->unique();
            $table->string('photo')->nullable(); // chemin de la photo de profil
            $table->enum('status', ['actif', 'inactif', 'suspendu'])->default('actif'); // actif, inactif, suspendu
            $table->enum('role', ['admin', 'berger'])->default('berger'); // admin, berger
            $table->timestamp('last_login_at')->nullable();
            $table->rememberToken();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('utilisateurs');
    }
};
