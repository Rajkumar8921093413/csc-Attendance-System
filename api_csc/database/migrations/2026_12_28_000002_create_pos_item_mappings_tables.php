<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('pos_item_course')) {
            Schema::create('pos_item_course', function (Blueprint $table) {
                $table->id();
                $table->foreignId('pos_item_id')->constrained('pos_items')->cascadeOnDelete();
                $table->foreignId('course_id')->constrained('courses')->cascadeOnDelete();
                $table->timestamps();

                $table->unique(['pos_item_id', 'course_id']);
            });
        }

        if (!Schema::hasTable('pos_item_package')) {
            Schema::create('pos_item_package', function (Blueprint $table) {
                $table->id();
                $table->foreignId('pos_item_id')->constrained('pos_items')->cascadeOnDelete();
                $table->foreignId('package_id')->constrained('packages')->cascadeOnDelete();
                $table->timestamps();

                $table->unique(['pos_item_id', 'package_id']);
            });
        }

        // Safe, idempotent backfill from legacy single package_id / course_id columns
        if (Schema::hasTable('pos_items')) {
            $now = now();

            $itemsWithPackage = DB::table('pos_items')
                ->whereNotNull('package_id')
                ->get(['id', 'package_id']);

            foreach ($itemsWithPackage as $row) {
                if (DB::table('packages')->where('id', $row->package_id)->exists()) {
                    DB::table('pos_item_package')->insertOrIgnore([
                        'pos_item_id' => $row->id,
                        'package_id' => $row->package_id,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }
            }

            $itemsWithCourse = DB::table('pos_items')
                ->whereNotNull('course_id')
                ->get(['id', 'course_id']);

            foreach ($itemsWithCourse as $row) {
                if (DB::table('courses')->where('id', $row->course_id)->exists()) {
                    DB::table('pos_item_course')->insertOrIgnore([
                        'pos_item_id' => $row->id,
                        'course_id' => $row->course_id,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('pos_item_package');
        Schema::dropIfExists('pos_item_course');
    }
};
