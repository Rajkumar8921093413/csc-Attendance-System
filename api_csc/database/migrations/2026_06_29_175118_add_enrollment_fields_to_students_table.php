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
            $table->string('enrollment_no')->unique()->nullable()->after('id');
            $table->string('common_ent_no')->unique()->nullable()->after('enrollment_no');
            $table->foreignId('offer_id')->nullable()->constrained('offers')->nullOnDelete()->after('batch_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('students', function (Blueprint $table) {
            $table->dropForeign(['offer_id']);
            $table->dropColumn(['offer_id', 'common_ent_no', 'enrollment_no']);
        });
    }
};
