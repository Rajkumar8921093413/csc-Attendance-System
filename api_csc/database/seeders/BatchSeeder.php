<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Batch;
use App\Models\Package;
use App\Models\Staff;
use Carbon\Carbon;

class BatchSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $package1 = Package::where('package_name', 'Full Stack Java Developer')->first();
        $package2 = Package::where('package_name', 'MERN Stack Masters')->first();

        $trainer1 = Staff::where('name', 'Dr. A. Ramesh')->first();
        $trainer2 = Staff::where('name', 'Ms. M. Kavitha')->first();

        if ($package1 && $trainer1) {
            $batch1 = Batch::create([
                'batch_name' => 'JAVA-MORN-B1',
                'package_id' => $package1->id,
                'trainer_id' => $trainer1->id,
                'room_name' => 'Lab 1 - Ground Floor',
                'start_date' => Carbon::now()->subDays(10)->format('Y-m-d'),
                'end_date' => Carbon::now()->addMonths(6)->format('Y-m-d'),
                'start_time' => '10:00 AM',
                'end_time' => '12:00 PM',
                'max_students' => 30,
                'status' => 'Active',
            ]);
            
            // Attach 2 random students enrolled in this package
            $students = \App\Models\Student::where('package_id', $package1->id)->take(2)->pluck('id');
            $batch1->students()->sync($students);
        }

        if ($package2 && $trainer2) {
            $batch2 = Batch::create([
                'batch_name' => 'MERN-EVE-B2',
                'package_id' => $package2->id,
                'trainer_id' => $trainer2->id,
                'room_name' => 'Lab 2 - First Floor',
                'start_date' => Carbon::now()->addDays(5)->format('Y-m-d'),
                'end_date' => Carbon::now()->addMonths(4)->format('Y-m-d'),
                'start_time' => '04:00 PM',
                'end_time' => '06:00 PM',
                'max_students' => 20,
                'status' => 'Upcoming',
            ]);
            
            // Attach 1 random student enrolled in this package
            $students = \App\Models\Student::where('package_id', $package2->id)->take(1)->pluck('id');
            $batch2->students()->sync($students);
        }
    }
}
