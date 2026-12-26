<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('students', function (Blueprint $table) {
            if (!Schema::hasColumn('students', 'book_status')) {
                $table->string('book_status')->default('Not Issued')->after('certificate_status');
            }
            if (!Schema::hasColumn('students', 'book_issued_at')) {
                $table->timestamp('book_issued_at')->nullable()->after('book_status');
            }
        });

        Schema::create('pos_book_issues', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->foreignId('fee_id')->nullable()->constrained('fees')->nullOnDelete();
            $table->foreignId('pos_item_id')->constrained('pos_items')->restrictOnDelete();
            $table->integer('quantity')->default(1);
            $table->date('issued_date')->index();
            $table->string('status')->default('Issued')->index();
            $table->text('remarks')->nullable();
            $table->foreignId('issued_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('returned_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pos_book_issues');

        Schema::table('students', function (Blueprint $table) {
            if (Schema::hasColumn('students', 'book_issued_at')) {
                $table->dropColumn('book_issued_at');
            }
            if (Schema::hasColumn('students', 'book_status')) {
                $table->dropColumn('book_status');
            }
        });
    }
};
