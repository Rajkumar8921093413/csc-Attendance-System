<?php

namespace Database\Seeders;

use App\Models\Student;
use App\Models\Package;
use Illuminate\Database\Seeder;

class StudentSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $package1 = Package::where('package_name', 'like', '%Full Stack%')->first();
        $package2 = Package::where('package_name', 'like', '%Frontend%')->first();
        
        $packageId1 = $package1 ? $package1->id : null;
        $packageId2 = $package2 ? $package2->id : null;

        // 1. College Student
        Student::create([
            'student_code' => 'CSC-STU-001',
            'first_name' => 'Rahul',
            'last_name' => 'Sharma',
            'gender' => 'Male',
            'dob' => '2002-05-14',
            'email' => 'rahul.s@example.com',
            'mobile' => '+91 98765 43210',
            'category' => 'College',
            'school_college_name' => 'PSG College of Technology',
            'standard' => 'B.E. CSE, 3rd Year',
            'father_name' => 'Mr. Sharma',
            'father_mobile' => '+91 98765 00001',
            'temp_address' => 'Peelamedu, Coimbatore',
            'perm_address' => 'Peelamedu, Coimbatore',
            'package_id' => $packageId1,
            'remarks' => 'Interested in backend development.',
        ]);

        // 2. School Student
        Student::create([
            'student_code' => 'CSC-STU-002',
            'first_name' => 'Priya',
            'last_name' => 'Dharshini',
            'gender' => 'Female',
            'dob' => '2006-08-22',
            'email' => 'priya.d@example.com',
            'mobile' => '+91 87654 32109',
            'category' => 'School',
            'school_college_name' => 'St. Joseph\'s Convent',
            'standard' => '11th Grade',
            'father_name' => 'Mr. Ramesh',
            'father_mobile' => '+91 87654 00002',
            'temp_address' => 'RS Puram, Coimbatore',
            'perm_address' => 'RS Puram, Coimbatore',
            'package_id' => $packageId2,
            'remarks' => 'Learning UI design concepts.',
        ]);

        // 3. Employee
        Student::create([
            'student_code' => 'CSC-STU-003',
            'first_name' => 'Sanjay',
            'last_name' => 'Kumar',
            'gender' => 'Male',
            'dob' => '1995-11-05',
            'email' => 'sanjay.k@example.com',
            'mobile' => '+91 76543 21098',
            'category' => 'Employee',
            'company_name' => 'Cognizant',
            'manager_name' => 'Mr. Venkat',
            'father_name' => 'Mr. Kumar',
            'father_mobile' => '+91 76543 00003',
            'temp_address' => 'Saravanampatti, Coimbatore',
            'perm_address' => 'Saravanampatti, Coimbatore',
            'package_id' => $packageId1,
            'remarks' => 'Upskilling for a senior role.',
        ]);
    }
}
