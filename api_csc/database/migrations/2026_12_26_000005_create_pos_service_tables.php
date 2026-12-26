<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pos_service_records', function (Blueprint $table) {
            $table->id();
            $table->string('service_code')->unique();
            $table->string('asset_name');
            $table->string('asset_category')->index();
            $table->string('asset_tag')->nullable();
            $table->text('issue_description');
            $table->string('vendor_name');
            $table->string('vendor_phone')->nullable();
            $table->date('sent_out_date')->index();
            $table->date('expected_return_date')->nullable();
            $table->date('returned_date')->nullable();
            $table->string('status')->default('Sent Out')->index();
            $table->decimal('service_cost', 10, 2)->default(0);
            $table->string('payment_status')->default('Pending');
            $table->text('work_done_notes')->nullable();
            $table->foreignId('expense_id')->nullable()->constrained('expenses')->nullOnDelete();
            $table->foreignId('handled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('pos_service_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_record_id')->constrained('pos_service_records')->cascadeOnDelete();
            $table->string('status');
            $table->text('remarks');
            $table->decimal('cost_delta', 10, 2)->nullable();
            $table->foreignId('logged_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pos_service_logs');
        Schema::dropIfExists('pos_service_records');
    }
};
