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
            if (!Schema::hasColumn('settings', 'whatsapp_auto_birthday_wish')) {
                $table->boolean('whatsapp_auto_birthday_wish')->default(false)->after('whatsapp_auto_new_admission');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('settings', function (Blueprint $table) {
            if (Schema::hasColumn('settings', 'whatsapp_auto_birthday_wish')) {
                $table->dropColumn('whatsapp_auto_birthday_wish');
            }
        });
    }
};
