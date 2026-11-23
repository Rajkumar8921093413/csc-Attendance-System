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
        Schema::create('student_lead_siblings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_lead_id')->constrained('student_leads')->onDelete('cascade');
            $table->string('sibling_name');
            $table->integer('age')->nullable();
            $table->string('sex', 20)->nullable(); // Male / Female / Other
            $table->string('education_details')->nullable();
            $table->timestamps();

            $table->index('student_lead_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('student_lead_siblings');
    }
};
