<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('staff_courses')) {
            Schema::create('staff_courses', function (Blueprint $table) {
                $table->id();
                $table->foreignId('staff_id')->constrained('staff')->onDelete('cascade');
                $table->foreignId('course_id')->constrained('courses')->onDelete('cascade');
                $table->timestamps();
                $table->unique(['staff_id', 'course_id']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('staff_courses');
    }
};
