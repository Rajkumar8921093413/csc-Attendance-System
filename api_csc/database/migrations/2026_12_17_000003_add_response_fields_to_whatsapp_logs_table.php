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
        Schema::table('whatsapp_logs', function (Blueprint $table) {
            if (!Schema::hasColumn('whatsapp_logs', 'provider_response')) {
                $table->json('provider_response')->nullable()->after('provider_message_id');
            }
            if (!Schema::hasColumn('whatsapp_logs', 'webhook_status_payload')) {
                $table->json('webhook_status_payload')->nullable()->after('provider_response');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('whatsapp_logs', function (Blueprint $table) {
            foreach (['provider_response', 'webhook_status_payload'] as $col) {
                if (Schema::hasColumn('whatsapp_logs', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
