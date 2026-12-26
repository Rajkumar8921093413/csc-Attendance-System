<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pos_purchases', function (Blueprint $table) {
            $table->id();
            $table->string('purchase_no')->unique();
            $table->date('purchase_date')->index();
            $table->string('supplier_name')->default('CSC Head Office');
            $table->string('invoice_no')->nullable();
            $table->string('payment_mode')->default('Cash');
            $table->string('payment_status')->default('Paid');
            $table->decimal('total_amount', 12, 2)->default(0);
            $table->integer('total_quantity')->default(0);
            $table->text('notes')->nullable();
            $table->foreignId('expense_id')->nullable()->constrained('expenses')->nullOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('pos_purchase_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('purchase_id')->constrained('pos_purchases')->cascadeOnDelete();
            $table->foreignId('pos_item_id')->constrained('pos_items')->restrictOnDelete();
            $table->integer('quantity');
            $table->decimal('unit_cost', 10, 2);
            $table->decimal('line_total', 12, 2);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pos_purchase_items');
        Schema::dropIfExists('pos_purchases');
    }
};
