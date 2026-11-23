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
        Schema::create('student_leads', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->date('dob')->nullable();
            $table->string('gender', 20)->default('Male');
            $table->string('school_name')->nullable();
            $table->string('standard', 50)->nullable();
            $table->string('section', 50)->nullable();
            $table->string('father_guardian_name')->nullable();
            $table->string('father_guardian_mobile', 20)->nullable();
            $table->text('residential_address')->nullable();
            $table->string('pincode', 10)->nullable();
            $table->string('student_mobile_number', 20)->nullable();
            $table->string('instagram_id')->nullable();
            $table->string('lead_status', 50)->default('New'); // New, Follow_up, Interested, Admitted, Dropped
            $table->text('notes')->nullable();
            $table->foreignId('converted_student_id')->nullable()->constrained('students')->onDelete('set null');
            $table->timestamp('converted_at')->nullable();
            $table->timestamps();

            // Search Indexes
            $table->index('name');
            $table->index('school_name');
            $table->index('standard');
            $table->index('lead_status');
            $table->index('student_mobile_number');
            $table->index('father_guardian_mobile');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('student_leads');
    }
};
