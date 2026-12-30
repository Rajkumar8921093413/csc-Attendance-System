<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('student_course_progress')) {
            Schema::create('student_course_progress', function (Blueprint $table) {
                $table->id();
                $table->foreignId('student_id')->constrained('students')->onDelete('cascade');
                $table->foreignId('course_id')->constrained('courses')->onDelete('cascade');
                $table->foreignId('batch_id')->nullable()->constrained('batches')->nullOnDelete();
                $table->string('status', 20)->default('pending');
                $table->foreignId('completed_by_staff_id')->nullable()->constrained('staff')->nullOnDelete();
                $table->timestamp('completed_at')->nullable();
                $table->timestamps();
                $table->unique(['student_id', 'course_id']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('student_course_progress');
    }
};
