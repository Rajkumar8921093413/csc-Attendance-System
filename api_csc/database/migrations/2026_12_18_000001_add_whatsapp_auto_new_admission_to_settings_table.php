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
            if (!Schema::hasColumn('settings', 'whatsapp_auto_new_admission')) {
                $table->boolean('whatsapp_auto_new_admission')->default(true)->after('whatsapp_auto_direct_enquiry');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('settings', function (Blueprint $table) {
            if (Schema::hasColumn('settings', 'whatsapp_auto_new_admission')) {
                $table->dropColumn('whatsapp_auto_new_admission');
            }
        });
    }
};
