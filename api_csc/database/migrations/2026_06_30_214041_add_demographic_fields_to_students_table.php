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
        Schema::table('students', function (Blueprint $table) {
            $table->string('religion')->nullable()->after('gender');
            $table->string('community')->nullable()->after('religion');
            $table->string('aadhar_card_no')->nullable()->after('community');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('students', function (Blueprint $table) {
            $table->dropColumn(['religion', 'community', 'aadhar_card_no']);
        });
    }
};
