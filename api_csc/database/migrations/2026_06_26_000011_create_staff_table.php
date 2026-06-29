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
        Schema::create('staff', function (Blueprint $table) {
            $table->id();
            $table->string('staff_code')->unique();
            $table->string('photo')->nullable();
            $table->string('name');
            $table->string('gender');
            $table->date('dob');
            $table->string('department');
            $table->string('designation');
            $table->string('qualification');
            $table->string('experience')->nullable();
            $table->string('mobile');
            $table->string('email')->unique();
            $table->decimal('salary', 10, 2);
            $table->date('joining_date');
            $table->text('address');
            $table->string('emergency_contact');
            $table->string('status')->default('active');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('staff');
    }
};
