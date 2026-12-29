<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (!Schema::hasTable('students') || !Schema::hasColumn('students', 'last_name')) {
            return;
        }

        Schema::table('students', function (Blueprint $table) {
            $table->string('last_name')->nullable()->default('')->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (!Schema::hasTable('students') || !Schema::hasColumn('students', 'last_name')) {
            return;
        }

        DB::table('students')->whereNull('last_name')->update(['last_name' => '']);

        Schema::table('students', function (Blueprint $table) {
            $table->string('last_name')->nullable(false)->default('')->change();
        });
    }
};
