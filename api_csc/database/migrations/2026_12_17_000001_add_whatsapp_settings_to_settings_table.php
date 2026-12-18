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
            if (!Schema::hasColumn('settings', 'whatsapp_enabled')) {
                $table->boolean('whatsapp_enabled')->default(true)->after('gemini_temperature');
            }
            if (!Schema::hasColumn('settings', 'whatsapp_api_url')) {
                $table->string('whatsapp_api_url')->nullable()->default('http://180.179.15.197/v23.0')->after('whatsapp_enabled');
            }
            if (!Schema::hasColumn('settings', 'whatsapp_phone_number_id')) {
                $table->string('whatsapp_phone_number_id')->nullable()->default('1040462359151663')->after('whatsapp_api_url');
            }
            if (!Schema::hasColumn('settings', 'whatsapp_access_token')) {
                $table->text('whatsapp_access_token')->nullable()->after('whatsapp_phone_number_id');
            }
            if (!Schema::hasColumn('settings', 'whatsapp_sender_number')) {
                $table->string('whatsapp_sender_number')->nullable()->default('+91 75984 61840')->after('whatsapp_access_token');
            }
            if (!Schema::hasColumn('settings', 'whatsapp_header_logo_url')) {
                $table->string('whatsapp_header_logo_url')->nullable()->default('https://admin-csc.ramsenterprises.com/csc-logo.png')->after('whatsapp_sender_number');
            }
            if (!Schema::hasColumn('settings', 'whatsapp_auto_direct_enquiry')) {
                $table->boolean('whatsapp_auto_direct_enquiry')->default(true)->after('whatsapp_header_logo_url');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('settings', function (Blueprint $table) {
            $cols = [
                'whatsapp_enabled',
                'whatsapp_api_url',
                'whatsapp_phone_number_id',
                'whatsapp_access_token',
                'whatsapp_sender_number',
                'whatsapp_header_logo_url',
                'whatsapp_auto_direct_enquiry',
            ];
            foreach ($cols as $col) {
                if (Schema::hasColumn('settings', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
