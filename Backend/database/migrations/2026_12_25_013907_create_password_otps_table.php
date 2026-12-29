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
        Schema::create('password_otps', function (Blueprint $table) {
            $table->string('email')->primary();           // un seul code par e-mail
            $table->string('code');                       // code OTP haché
            $table->unsignedTinyInteger('attempts')->default(0); // nombre d'essais
            $table->timestamp('expires_at');              // date d'expiration
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('password_otps');
    }
};
