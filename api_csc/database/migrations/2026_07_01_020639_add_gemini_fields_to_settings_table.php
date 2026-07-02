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
        Schema::table('settings', function (Blueprint $table) {
            $table->string('gemini_api_key')->nullable();
            $table->string('gemini_model')->default('gemini-1.5-pro');
            $table->integer('gemini_max_tokens')->default(2048);
            $table->decimal('gemini_temperature', 3, 2)->default(0.70);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('settings', function (Blueprint $table) {
            $table->dropColumn([
                'gemini_api_key',
                'gemini_model',
                'gemini_max_tokens',
                'gemini_temperature'
            ]);
        });
    }
};
