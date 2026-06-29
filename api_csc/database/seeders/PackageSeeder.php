<?php

namespace Database\Seeders;

use App\Models\Package;
use App\Models\Course;
use Illuminate\Database\Seeder;

class PackageSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Get courses to attach to packages
        $javaCourse = Course::where('course_name', 'like', '%Java%')->first();
        $uiCourse = Course::where('course_name', 'like', '%UI%')->first();

        $courseIds = [];
        if ($javaCourse) $courseIds[] = $javaCourse->id;
        if ($uiCourse) $courseIds[] = $uiCourse->id;

        // 1. Full Stack Masterclass
        $pkg1 = Package::create([
            'package_name' => 'Full Stack Masterclass',
            'description' => 'Comprehensive training covering both frontend UI and backend Java programming.',
            'original_amount' => 40000.00,
            'discount_amount' => 5000.00,
            'final_amount' => 35000.00,
            'duration_months' => 6,
            'daily_hours' => 3.0,
            'status' => 'active',
        ]);
        if (!empty($courseIds)) {
            $pkg1->courses()->sync($courseIds);
        }

        // 2. Frontend Developer Bootcamp
        $pkg2 = Package::create([
            'package_name' => 'Frontend Developer Bootcamp',
            'description' => 'Intensive bootcamp focused purely on modern UI development and styling.',
            'original_amount' => 20000.00,
            'discount_amount' => 2000.00,
            'final_amount' => 18000.00,
            'duration_months' => 3,
            'daily_hours' => 2.0,
            'status' => 'active',
        ]);
        if ($uiCourse) {
            $pkg2->courses()->sync([$uiCourse->id]);
        }

        // 3. Enterprise Java Pro
        $pkg3 = Package::create([
            'package_name' => 'Enterprise Java Pro',
            'description' => 'Advanced Java backend engineering with Spring Boot and Microservices.',
            'original_amount' => 25000.00,
            'discount_amount' => 0.00,
            'final_amount' => 25000.00,
            'duration_months' => 4,
            'daily_hours' => 2.0,
            'status' => 'active',
        ]);
        if ($javaCourse) {
            $pkg3->courses()->sync([$javaCourse->id]);
        }
    }
}
