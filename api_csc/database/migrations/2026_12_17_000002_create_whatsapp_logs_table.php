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
        Schema::create('whatsapp_logs', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->string('module', 50)->index();
            $table->unsignedBigInteger('reference_id')->nullable()->index();
            $table->string('reference_code', 50)->nullable();
            $table->string('recipient_name')->nullable();
            $table->string('recipient_phone', 25);
            $table->string('template_name', 100);
            $table->string('category', 30)->default('UTILITY');
            $table->json('payload')->nullable();
            $table->string('status', 20)->index();
            $table->string('provider_message_id')->nullable();
            $table->text('error_message')->nullable();
            $table->unsignedBigInteger('sent_by')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('whatsapp_logs');
    }
};
