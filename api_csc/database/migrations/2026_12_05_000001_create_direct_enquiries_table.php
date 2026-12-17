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
        Schema::create('direct_enquiries', function (Blueprint $table) {
            $table->id();
            $table->string('enquiry_code')->unique();
            $table->date('enquiry_date')->nullable();
            $table->string('name');
            $table->date('dob')->nullable();
            $table->string('gender')->nullable();
            $table->string('mobile', 20)->index();
            $table->string('alternate_mobile', 20)->nullable();
            $table->string('email')->nullable();
            $table->string('father_guardian_name')->nullable();
            $table->string('father_guardian_mobile', 20)->nullable();
            $table->text('address')->nullable();
            $table->string('pincode', 15)->nullable();
            $table->string('area_city')->nullable();
            $table->string('category')->default('School');
            $table->string('qualification_institution')->nullable();
            $table->string('standard_course')->nullable();
            $table->string('interested_course')->nullable();
            $table->foreignId('interested_package_id')->nullable()->constrained('packages')->nullOnDelete();
            $table->string('preferred_timing')->nullable();
            $table->string('enquiry_source')->default('Walk-in');
            $table->string('referred_by')->nullable();
            $table->string('handled_by')->nullable();
            $table->string('lead_status')->default('New')->index();
            $table->date('next_follow_up_date')->nullable()->index();
            $table->text('notes')->nullable();
            $table->foreignId('converted_student_id')->nullable()->constrained('students')->nullOnDelete();
            $table->timestamp('converted_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('direct_enquiries');
    }
};
