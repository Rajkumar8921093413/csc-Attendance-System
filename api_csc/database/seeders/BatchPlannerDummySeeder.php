<?php

namespace Database\Seeders;

use App\Models\Batch;
use App\Models\Course;
use App\Models\Package;
use App\Models\Staff;
use App\Models\Student;
use App\Models\StudentCourseProgress;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class BatchPlannerDummySeeder extends Seeder
{
    /**
     * Standalone idempotent dummy seeder for local Batch Planner & Staff Batches testing.
     * Intentionally NOT called in DatabaseSeeder so Hostinger production stays clean.
     */
    public function run(): void
    {
        if (!app()->environment(['local', 'testing'])) {
            $this->command?->warn('BatchPlannerDummySeeder skipped: allowed only in local/testing environments.');
            return;
        }

        // 1.1 Seed 6 Core Courses (reuse existing by course_name or create)
        $coursesSpec = [
            ['course_name' => 'Python Programming', 'duration' => '2 Months', 'total_hours' => 60, 'level' => 'Intermediate'],
            ['course_name' => 'Core Java', 'duration' => '2 Months', 'total_hours' => 60, 'level' => 'Intermediate'],
            ['course_name' => 'JavaScript & React', 'duration' => '2 Months', 'total_hours' => 60, 'level' => 'Intermediate'],
            ['course_name' => 'C & C++', 'duration' => '1.5 Months', 'total_hours' => 45, 'level' => 'Foundation'],
            ['course_name' => 'Tally Prime & GST', 'duration' => '2 Months', 'total_hours' => 50, 'level' => 'Accounts'],
            ['course_name' => 'MS-Office & Excel', 'duration' => '1.5 Months', 'total_hours' => 40, 'level' => 'Foundation'],
        ];

        $courses = [];
        foreach ($coursesSpec as $spec) {
            $courses[$spec['course_name']] = Course::firstOrCreate(
                ['course_name' => $spec['course_name']],
                [
                    'description' => "{$spec['course_name']} structured practical lab curriculum.",
                    'duration' => $spec['duration'],
                    'total_hours' => $spec['total_hours'],
                    'level' => $spec['level'],
                    'status' => 'Active',
                ]
            );
        }

        // 1.2 Seed 3 Multi-Course Packages mapped via package_courses
        $packagesSpec = [
            [
                'package_name' => 'HDCA (Demo)',
                'description' => 'Honours Diploma in Computer Application (Demo)',
                'original_amount' => 18000,
                'discount_amount' => 2000,
                'gst_percentage' => 18,
                'final_amount' => 16000,
                'duration_hours' => 150,
                'daily_hours' => 1.0,
                'courses' => ['MS-Office & Excel', 'Tally Prime & GST', 'Python Programming'],
            ],
            [
                'package_name' => 'Java Full Stack (Demo)',
                'description' => 'Core Foundation, Java OOP & Modern React Track (Demo)',
                'original_amount' => 24000,
                'discount_amount' => 3000,
                'gst_percentage' => 18,
                'final_amount' => 21000,
                'duration_hours' => 165,
                'daily_hours' => 1.0,
                'courses' => ['C & C++', 'Core Java', 'JavaScript & React'],
            ],
            [
                'package_name' => 'Python Full Stack (Demo)',
                'description' => 'C/C++ Logic, Python & React Web Stack (Demo)',
                'original_amount' => 23000,
                'discount_amount' => 2500,
                'gst_percentage' => 18,
                'final_amount' => 20500,
                'duration_hours' => 165,
                'daily_hours' => 1.0,
                'courses' => ['C & C++', 'Python Programming', 'JavaScript & React'],
            ],
        ];

        $packages = [];
        foreach ($packagesSpec as $spec) {
            $courseNames = $spec['courses'];
            unset($spec['courses']);

            $pkg = Package::firstOrCreate(
                ['package_name' => $spec['package_name']],
                array_merge($spec, ['status' => 'Active'])
            );

            $courseIds = array_map(fn ($name) => $courses[$name]->id, $courseNames);
            $pkg->courses()->syncWithoutDetaching($courseIds);
            $packages[$spec['package_name']] = $pkg;
        }

        // 1.3 Seed 4 Eligible Trainers + staff_courses pivot
        $trainersSpec = [
            [
                'staff_code' => 'STF-DEMO-01',
                'name' => 'Rajkumar Trainer',
                'gender' => 'Male',
                'dob' => '1991-04-12',
                'department' => 'Software Engineering',
                'designation' => 'Senior Full Stack Trainer',
                'qualification' => 'M.E. Computer Science',
                'experience' => '7 Years',
                'mobile' => '9842111001',
                'email' => 'rajkumar.demo@csc.local',
                'salary' => 42000,
                'shift_time_from' => '09:00',
                'shift_time_to' => '18:00',
                'courses' => ['Core Java', 'Python Programming', 'JavaScript & React'],
            ],
            [
                'staff_code' => 'STF-DEMO-02',
                'name' => 'Priya Trainer',
                'gender' => 'Female',
                'dob' => '1993-07-19',
                'department' => 'Office & Accounting',
                'designation' => 'Tally & MS-Office Trainer',
                'qualification' => 'M.Com, PGDCA',
                'experience' => '5 Years',
                'mobile' => '9842111002',
                'email' => 'priya.demo@csc.local',
                'salary' => 34000,
                'shift_time_from' => '09:00',
                'shift_time_to' => '18:00',
                'courses' => ['MS-Office & Excel', 'Tally Prime & GST'],
            ],
            [
                'staff_code' => 'STF-DEMO-03',
                'name' => 'Karthik Trainer',
                'gender' => 'Male',
                'dob' => '1992-11-03',
                'department' => 'Programming Languages',
                'designation' => 'C++ & Python Trainer',
                'qualification' => 'B.Tech IT',
                'experience' => '6 Years',
                'mobile' => '9842111003',
                'email' => 'karthik.demo@csc.local',
                'salary' => 38000,
                'shift_time_from' => '09:00',
                'shift_time_to' => '18:00',
                'courses' => ['C & C++', 'Python Programming'],
            ],
            [
                'staff_code' => 'STF-DEMO-04',
                'name' => 'Divya Trainer',
                'gender' => 'Female',
                'dob' => '1994-02-25',
                'department' => 'Computer Applications',
                'designation' => 'Multi-Skill Lab Trainer',
                'qualification' => 'MCA',
                'experience' => '4 Years',
                'mobile' => '9842111004',
                'email' => 'divya.demo@csc.local',
                'salary' => 35000,
                'shift_time_from' => '09:00',
                'shift_time_to' => '18:00',
                'courses' => ['Core Java', 'Tally Prime & GST', 'MS-Office & Excel'],
            ],
        ];

        $trainers = [];
        foreach ($trainersSpec as $spec) {
            $eligibleNames = $spec['courses'];
            unset($spec['courses']);

            $staff = Staff::updateOrCreate(
                ['staff_code' => $spec['staff_code']],
                array_merge($spec, [
                    'joining_date' => '2024-06-01',
                    'address' => 'Mayiladuthurai, Tamil Nadu',
                    'emergency_contact' => '9842111099',
                    'status' => 'Active',
                ])
            );

            $eligibleIds = array_map(fn ($name) => $courses[$name]->id, $eligibleNames);
            $staff->courses()->syncWithoutDetaching($eligibleIds);
            $trainers[$spec['staff_code']] = $staff;
        }

        // 1.4 Seed 14 Active Demo Students (BP-DEMO-01 .. BP-DEMO-14)
        $studentsSpec = [
            // 8 Unassigned / Ready-to-Drag Students
            ['code' => 'BP-DEMO-01', 'name' => 'Aarav Krishnan', 'gender' => 'Male', 'mobile' => '9789001001', 'pkg' => 'HDCA (Demo)', 'cat' => 'College'],
            ['code' => 'BP-DEMO-02', 'name' => 'Meenakshi Sundaram', 'gender' => 'Female', 'mobile' => '9789001002', 'pkg' => 'Java Full Stack (Demo)', 'cat' => 'College'],
            ['code' => 'BP-DEMO-03', 'name' => 'Santhosh Kumar', 'gender' => 'Male', 'mobile' => '9789001003', 'pkg' => 'Python Full Stack (Demo)', 'cat' => 'Employee'],
            ['code' => 'BP-DEMO-04', 'name' => 'Keerthana Devi', 'gender' => 'Female', 'mobile' => '9789001004', 'pkg' => 'HDCA (Demo)', 'cat' => 'School'],
            ['code' => 'BP-DEMO-05', 'name' => 'Vigneshwaran R', 'gender' => 'Male', 'mobile' => '9789001005', 'pkg' => 'Java Full Stack (Demo)', 'cat' => 'College'],
            ['code' => 'BP-DEMO-06', 'name' => 'Nandhini Balan', 'gender' => 'Female', 'mobile' => '9789001006', 'pkg' => 'Python Full Stack (Demo)', 'cat' => 'College'],
            ['code' => 'BP-DEMO-07', 'name' => 'Harishankar M', 'gender' => 'Male', 'mobile' => '9789001007', 'pkg' => 'HDCA (Demo)', 'cat' => 'Employee'],
            ['code' => 'BP-DEMO-08', 'name' => 'Pavithra Selvam', 'gender' => 'Female', 'mobile' => '9789001008', 'pkg' => 'Java Full Stack (Demo)', 'cat' => 'College'],

            // 3 Partially Completed Students (1 course completed, 1 in morning batch, remaining pending)
            ['code' => 'BP-DEMO-09', 'name' => 'Dinesh Babu', 'gender' => 'Male', 'mobile' => '9789001009', 'pkg' => 'Java Full Stack (Demo)', 'cat' => 'College'],
            ['code' => 'BP-DEMO-10', 'name' => 'Lavanya Murugan', 'gender' => 'Female', 'mobile' => '9789001010', 'pkg' => 'Python Full Stack (Demo)', 'cat' => 'College'],
            ['code' => 'BP-DEMO-11', 'name' => 'Praveen Raj S', 'gender' => 'Male', 'mobile' => '9789001011', 'pkg' => 'HDCA (Demo)', 'cat' => 'Employee'],

            // 3 Currently Enrolled Students across morning + afternoon non-overlapping slots
            ['code' => 'BP-DEMO-12', 'name' => 'Sharmila Natarajan', 'gender' => 'Female', 'mobile' => '9789001012', 'pkg' => 'HDCA (Demo)', 'cat' => 'College'],
            ['code' => 'BP-DEMO-13', 'name' => 'Gokulnath V', 'gender' => 'Male', 'mobile' => '9789001013', 'pkg' => 'Java Full Stack (Demo)', 'cat' => 'College'],
            ['code' => 'BP-DEMO-14', 'name' => 'Anitha Rajendran', 'gender' => 'Female', 'mobile' => '9789001014', 'pkg' => 'Python Full Stack (Demo)', 'cat' => 'Employee'],
        ];

        $students = [];
        foreach ($studentsSpec as $idx => $spec) {
            $num = str_pad((string) ($idx + 1), 2, '0', STR_PAD_LEFT);
            $students[$spec['code']] = Student::updateOrCreate(
                ['student_code' => $spec['code']],
                [
                    'enrollment_no' => "BP26DEMO{$num}",
                    'common_ent_no' => "CE26DEMO{$num}",
                    'first_name' => $spec['name'],
                    'last_name' => '',
                    'gender' => $spec['gender'],
                    'dob' => '2004-05-15',
                    'mobile' => $spec['mobile'],
                    'category' => $spec['cat'],
                    'package_id' => $packages[$spec['pkg']]->id,
                    'status' => 'Active',
                ]
            );
        }

        $completedAt = Carbon::now()->subDays(5);

        // Mark 1 completed prerequisite course for the 3 partially completed students
        $priorCompletions = [
            ['student' => 'BP-DEMO-09', 'course' => 'C & C++', 'staff' => 'STF-DEMO-03'],
            ['student' => 'BP-DEMO-10', 'course' => 'C & C++', 'staff' => 'STF-DEMO-03'],
            ['student' => 'BP-DEMO-11', 'course' => 'MS-Office & Excel', 'staff' => 'STF-DEMO-02'],
        ];
        foreach ($priorCompletions as $pc) {
            StudentCourseProgress::updateOrCreate(
                [
                    'student_id' => $students[$pc['student']]->id,
                    'course_id' => $courses[$pc['course']]->id,
                ],
                [
                    'batch_id' => null,
                    'status' => 'completed',
                    'completed_by_staff_id' => $trainers[$pc['staff']]->id,
                    'completed_at' => $completedAt,
                ]
            );
        }

        // Seed pending rows for unassigned demo students so progress records match package cleanly
        foreach (range(1, 8) as $n) {
            $sCode = 'BP-DEMO-' . str_pad((string) $n, 2, '0', STR_PAD_LEFT);
            $stu = $students[$sCode];
            $pkg = collect($packages)->firstWhere('id', $stu->package_id);
            foreach ($pkg?->courses ?? [] as $pkgCourse) {
                StudentCourseProgress::firstOrCreate(
                    [
                        'student_id' => $stu->id,
                        'course_id' => $pkgCourse->id,
                    ],
                    [
                        'batch_id' => null,
                        'status' => 'pending',
                    ]
                );
            }
        }

        // 1.5 Seed 6 Active Batches covering sequential trainer slots, dual course timings & auto-close batch
        $today = Carbon::today();
        $startDate = $today->toDateString();
        $endDate = $today->copy()->addDays(30)->toDateString();

        $batchesSpec = [
            [
                'batch_name' => 'DEMO-BATCH-01',
                'course' => 'Core Java',
                'trainer' => 'STF-DEMO-01',
                'room_name' => 'Lab 1',
                'start_time' => '10:00:00',
                'end_time' => '11:00:00',
                'students' => [
                    ['code' => 'BP-DEMO-09', 'status' => 'in_progress'],
                    ['code' => 'BP-DEMO-12', 'status' => 'in_progress'],
                ],
            ],
            [
                'batch_name' => 'DEMO-BATCH-02',
                'course' => 'Python Programming',
                'trainer' => 'STF-DEMO-01',
                'room_name' => 'Lab 1',
                'start_time' => '14:00:00',
                'end_time' => '15:00:00',
                'students' => [
                    ['code' => 'BP-DEMO-12', 'status' => 'in_progress'],
                    ['code' => 'BP-DEMO-14', 'status' => 'in_progress'],
                ],
            ],
            [
                'batch_name' => 'DEMO-BATCH-03',
                'course' => 'JavaScript & React',
                'trainer' => 'STF-DEMO-01',
                'room_name' => 'Lab 1',
                'start_time' => '15:00:00',
                'end_time' => '16:00:00',
                'students' => [
                    ['code' => 'BP-DEMO-13', 'status' => 'in_progress'],
                ],
            ],
            [
                'batch_name' => 'DEMO-BATCH-04',
                'course' => 'Python Programming',
                'trainer' => 'STF-DEMO-03',
                'room_name' => 'Lab 2',
                'start_time' => '10:00:00',
                'end_time' => '11:00:00',
                'students' => [
                    ['code' => 'BP-DEMO-10', 'status' => 'in_progress'],
                    ['code' => 'BP-DEMO-13', 'status' => 'in_progress'],
                ],
            ],
            [
                'batch_name' => 'DEMO-BATCH-05',
                'course' => 'Tally Prime & GST',
                'trainer' => 'STF-DEMO-02',
                'room_name' => 'Lab 3',
                'start_time' => '09:00:00',
                'end_time' => '10:00:00',
                'students' => [
                    ['code' => 'BP-DEMO-12', 'status' => 'completed'],
                    ['code' => 'BP-DEMO-14', 'status' => 'completed'],
                    ['code' => 'BP-DEMO-11', 'status' => 'in_progress'],
                ],
            ],
            [
                'batch_name' => 'DEMO-BATCH-06',
                'course' => 'MS-Office & Excel',
                'trainer' => 'STF-DEMO-04',
                'room_name' => 'Lab 3',
                'start_time' => '11:00:00',
                'end_time' => '12:00:00',
                'students' => [
                    ['code' => 'BP-DEMO-13', 'status' => 'in_progress'],
                    ['code' => 'BP-DEMO-14', 'status' => 'in_progress'],
                ],
            ],
        ];

        $seededBatches = [];
        foreach ($batchesSpec as $spec) {
            $course = $courses[$spec['course']];
            $trainer = $trainers[$spec['trainer']];

            $batch = Batch::updateOrCreate(
                ['batch_name' => $spec['batch_name']],
                [
                    'course_id' => $course->id,
                    'trainer_id' => $trainer->id,
                    'room_name' => $spec['room_name'],
                    'start_date' => $startDate,
                    'end_date' => $endDate,
                    'start_time' => $spec['start_time'],
                    'end_time' => $spec['end_time'],
                    'max_students' => 8,
                    'status' => 'Active',
                ]
            );

            $enrolledIds = [];
            foreach ($spec['students'] as $entry) {
                $stu = $students[$entry['code']];
                $enrolledIds[] = $stu->id;
                $isDone = $entry['status'] === 'completed';

                StudentCourseProgress::updateOrCreate(
                    [
                        'student_id' => $stu->id,
                        'course_id' => $course->id,
                    ],
                    [
                        'batch_id' => $batch->id,
                        'status' => $entry['status'],
                        'completed_by_staff_id' => $isDone ? $trainer->id : null,
                        'completed_at' => $isDone ? $completedAt : null,
                    ]
                );
            }

            $batch->students()->sync($enrolledIds);
            $seededBatches[] = $batch;
        }

        $this->command?->info(
            sprintf(
                'BatchPlannerDummySeeder complete -> Courses: %d | Packages: %d | Trainers: %d | Demo Students: %d | Active Batches: %d',
                count($courses),
                count($packages),
                count($trainers),
                count($students),
                count($seededBatches)
            )
        );
    }
}
