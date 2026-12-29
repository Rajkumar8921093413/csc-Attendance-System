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
        if (!Schema::hasTable('payments')) {
            return;
        }

        Schema::table('payments', function (Blueprint $table) {
            if (!Schema::hasColumn('payments', 'receipt_no')) {
                $table->string('receipt_no', 60)->nullable()->unique()->after('fee_id');
            }
            if (!Schema::hasColumn('payments', 'manual_bill_no')) {
                $table->string('manual_bill_no', 100)->nullable()->after('reference_no');
            }
            if (!Schema::hasColumn('payments', 'bill_notes')) {
                $table->text('bill_notes')->nullable()->after('manual_bill_no');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (!Schema::hasTable('payments')) {
            return;
        }

        Schema::table('payments', function (Blueprint $table) {
            if (Schema::hasColumn('payments', 'receipt_no')) {
                $table->dropUnique(['receipt_no']);
                $table->dropColumn('receipt_no');
            }
            if (Schema::hasColumn('payments', 'manual_bill_no')) {
                $table->dropColumn('manual_bill_no');
            }
            if (Schema::hasColumn('payments', 'bill_notes')) {
                $table->dropColumn('bill_notes');
            }
        });
    }
};
