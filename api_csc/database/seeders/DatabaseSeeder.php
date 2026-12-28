<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Role;
use App\Models\RolePermission;
use App\Models\Staff;
use App\Models\Course;
use App\Models\CourseTopic;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Create Roles
        $superAdminRole = Role::create([
            'role_name' => 'Super Admin',
        ]);

        $adminRole = Role::create([
            'role_name' => 'Admin',
        ]);

        $staffRole = Role::create([
            'role_name' => 'Staff',
        ]);

        // 2. Create Role Permissions for Admin and Staff
        // Admin permissions for all modules
        $modules = ['dashboard', 'kiosk', 'students', 'attendance', 'staff', 'courses', 'packages', 'offers', 'batches', 'timetable', 'fees', 'expenses', 'pos', 'analytics', 'reports', 'notifications', 'settings', 'profile'];
        foreach ($modules as $module) {
            RolePermission::create([
                'role_id' => $adminRole->id,
                'module_name' => $module,
                'can_view' => true,
                'can_add' => true,
                'can_edit' => true,
                'can_delete' => true,
            ]);
        }

        // Staff permissions (restricted)
        $staffPermissions = [
            'dashboard' => ['can_view' => true, 'can_add' => false, 'can_edit' => false, 'can_delete' => false],
            'students' => ['can_view' => true, 'can_add' => true, 'can_edit' => true, 'can_delete' => false],
            'attendance' => ['can_view' => true, 'can_add' => true, 'can_edit' => true, 'can_delete' => false],
            'batches' => ['can_view' => true, 'can_add' => false, 'can_edit' => false, 'can_delete' => false],
            'reports' => ['can_view' => true, 'can_add' => false, 'can_edit' => false, 'can_delete' => false],
            'profile' => ['can_view' => true, 'can_add' => true, 'can_edit' => true, 'can_delete' => false],
            'kiosk' => ['can_view' => true, 'can_add' => true, 'can_edit' => false, 'can_delete' => false],
            'courses' => ['can_view' => true, 'can_add' => false, 'can_edit' => false, 'can_delete' => false],
            'packages' => ['can_view' => true, 'can_add' => false, 'can_edit' => false, 'can_delete' => false],
        ];

        foreach ($staffPermissions as $module => $perms) {
            RolePermission::create([
                'role_id' => $staffRole->id,
                'module_name' => $module,
                'can_view' => $perms['can_view'],
                'can_add' => $perms['can_add'],
                'can_edit' => $perms['can_edit'],
                'can_delete' => $perms['can_delete'],
            ]);
        }

        // 3. Create Super Admin User
        User::create([
            'name' => 'Super Admin',
            'email' => 'superadmin',
            'password' => Hash::make('password'),
            'role_id' => $superAdminRole->id,
            'status' => 'active',
        ]);

        User::create([
            'name' => 'Admin User',
            'email' => 'admin',
            'password' => Hash::make('password'),
            'role_id' => $adminRole->id,
            'status' => 'active',
        ]);

        // 4. Create Staff User
        User::create([
            'name' => 'Staff User',
            'email' => 'staff',
            'password' => Hash::make('password'),
            'role_id' => $staffRole->id,
            'status' => 'active',
        ]);

        // 5. Seed default Staff Profiles in the staff table
        Staff::create([
            'staff_code' => 'CSC-STF-001',
            'photo' => null,
            'name' => 'Dr. A. Ramesh',
            'gender' => 'Male',
            'dob' => '1985-05-15',
            'department' => 'Software Engineering',
            'designation' => 'Senior Java Trainer',
            'qualification' => 'Ph.D. in Computer Science',
            'experience' => '10 Years',
            'mobile' => '+91 99887 76655',
            'email' => 'ramesh@example.com',
            'salary' => 75000.00,
            'joining_date' => '2020-01-10',
            'address' => '123, Vadavalli, Coimbatore',
            'emergency_contact' => '+91 99887 76600',
            'status' => 'active',
        ]);

        Staff::create([
            'staff_code' => 'CSC-STF-002',
            'photo' => null,
            'name' => 'Ms. M. Kavitha',
            'gender' => 'Female',
            'dob' => '1990-08-20',
            'department' => 'Web Technologies',
            'designation' => 'React & JS Trainer',
            'qualification' => 'M.E. in Software Engineering',
            'experience' => '5 Years',
            'mobile' => '+91 88776 65544',
            'email' => 'kavitha@example.com',
            'salary' => 50000.00,
            'joining_date' => '2022-03-15',
            'address' => '45, Peelamedu, Coimbatore',
            'emergency_contact' => '+91 88776 65500',
            'status' => 'active',
        ]);

        // 6. Seed default courses and topics
        $course1 = Course::create([
            'course_name' => 'Java Programming Essentials',
            'description' => 'Core concepts, OOP, data structure fundamentals, and JDBC connection databases.',
            'duration' => '3 Months',
            'total_hours' => 3,
            'level' => 'Java',
            'status' => 'Active',
        ]);

        $topics1 = ['Variables', 'Operators', 'Loops', 'OOP', 'Collections', 'JDBC', 'Project'];
        foreach ($topics1 as $index => $topicName) {
            CourseTopic::create([
                'course_id' => $course1->id,
                'topic_name' => $topicName,
                'topic_order' => $index + 1,
            ]);
        }

        $course2 = Course::create([
            'course_name' => 'Frontend UI Development',
            'description' => 'Responsive styling layouts, grid structures, animation libraries, and framework states.',
            'duration' => '2 Months',
            'total_hours' => 2,
            'level' => 'Web',
            'status' => 'Active',
        ]);

        $topics2 = ['HTML5', 'CSS3', 'Flexbox', 'Tailwind', 'Vanilla JS', 'DOM', 'Deploy'];
        foreach ($topics2 as $index => $topicName) {
            CourseTopic::create([
                'course_id' => $course2->id,
                'topic_name' => $topicName,
                'topic_order' => $index + 1,
            ]);
        }

        $course3 = Course::create([
            'course_name' => 'React & App Architecture',
            'description' => 'Component composition, hooks pipelines, state management, API routing integrations.',
            'duration' => '2.5 Months',
            'total_hours' => 3,
            'level' => 'React',
            'status' => 'Active',
        ]);

        $topics3 = ['JSX', 'State & Props', 'Hooks API', 'Context', 'Redux Toolkit', 'Routing'];
        foreach ($topics3 as $index => $topicName) {
            CourseTopic::create([
                'course_id' => $course3->id,
                'topic_name' => $topicName,
                'topic_order' => $index + 1,
            ]);
        }

        // 7. Seed Packages
        $this->call([
            PackageSeeder::class,
            StudentSeeder::class,
            BatchSeeder::class,
        ]);
    }
}
