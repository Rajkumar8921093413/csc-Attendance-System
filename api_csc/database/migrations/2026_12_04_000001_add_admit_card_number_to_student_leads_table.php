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
        Schema::table('student_leads', function (Blueprint $table) {
            if (!Schema::hasColumn('student_leads', 'admit_card_number')) {
                $table->string('admit_card_number', 50)->nullable()->unique()->after('standard');
            }
            // Ensure standard column has plenty of room for full class labels
            $table->string('standard', 100)->nullable()->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('student_leads', function (Blueprint $table) {
            if (Schema::hasColumn('student_leads', 'admit_card_number')) {
                $table->dropUnique(['admit_card_number']);
                $table->dropColumn('admit_card_number');
            }
            $table->string('standard', 50)->nullable()->change();
        });
    }
};
