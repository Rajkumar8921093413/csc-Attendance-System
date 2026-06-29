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
        Schema::table('offers', function (Blueprint $table) {
            $table->boolean('is_merit_based')->default(false)->after('to_date');
            $table->json('merit_brackets')->nullable()->after('is_merit_based');
            $table->decimal('discount_percentage', 5, 2)->nullable()->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('offers', function (Blueprint $table) {
            $table->dropColumn(['is_merit_based', 'merit_brackets']);
            $table->decimal('discount_percentage', 5, 2)->nullable(false)->change();
        });
    }
};
