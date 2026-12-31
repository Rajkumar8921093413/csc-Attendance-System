<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\RolePermission;
use Illuminate\Database\Seeder;

class RolesAndPermissionsSeeder extends Seeder
{
    public const CANONICAL_MODULES = [
        'dashboard',
        'analytics',
        'reports',
        'students',
        'attendance',
        'kiosk',
        'staff',
        'courses',
        'packages',
        'offers',
        'batches',
        'fees',
        'expenses',
        'pos',
        'notifications',
        'roles',
        'settings',
        'profile',
    ];

    /**
     * Production-safe & 100% idempotent RBAC role & permission seeder.
     */
    public function run(): void
    {
        // Clean up legacy timetable permission entries if present
        RolePermission::where('module_name', 'timetable')->delete();

        $allTrue = array_fill_keys(self::CANONICAL_MODULES, [
            'can_view' => true,
            'can_add' => true,
            'can_edit' => true,
            'can_delete' => true,
        ]);

        $rolePresets = [
            'Super Admin' => $allTrue,
            'Admin' => $allTrue,
            'Staff' => [
                'dashboard' => ['can_view' => true, 'can_add' => false, 'can_edit' => false, 'can_delete' => false],
                'students' => ['can_view' => true, 'can_add' => false, 'can_edit' => false, 'can_delete' => false],
                'attendance' => ['can_view' => true, 'can_add' => true, 'can_edit' => true, 'can_delete' => false],
                'batches' => ['can_view' => true, 'can_add' => false, 'can_edit' => true, 'can_delete' => false],
                'courses' => ['can_view' => true, 'can_add' => false, 'can_edit' => false, 'can_delete' => false],
                'packages' => ['can_view' => true, 'can_add' => false, 'can_edit' => false, 'can_delete' => false],
                'kiosk' => ['can_view' => true, 'can_add' => true, 'can_edit' => false, 'can_delete' => false],
                'profile' => ['can_view' => true, 'can_add' => false, 'can_edit' => true, 'can_delete' => false],
            ],
            'Counselor' => [
                'dashboard' => ['can_view' => true, 'can_add' => false, 'can_edit' => false, 'can_delete' => false],
                'students' => ['can_view' => true, 'can_add' => true, 'can_edit' => true, 'can_delete' => false],
                'courses' => ['can_view' => true, 'can_add' => false, 'can_edit' => false, 'can_delete' => false],
                'packages' => ['can_view' => true, 'can_add' => false, 'can_edit' => false, 'can_delete' => false],
                'offers' => ['can_view' => true, 'can_add' => false, 'can_edit' => false, 'can_delete' => false],
                'fees' => ['can_view' => true, 'can_add' => true, 'can_edit' => false, 'can_delete' => false],
                'batches' => ['can_view' => true, 'can_add' => false, 'can_edit' => false, 'can_delete' => false],
                'profile' => ['can_view' => true, 'can_add' => false, 'can_edit' => true, 'can_delete' => false],
            ],
            'Accountant' => [
                'dashboard' => ['can_view' => true, 'can_add' => false, 'can_edit' => false, 'can_delete' => false],
                'students' => ['can_view' => true, 'can_add' => false, 'can_edit' => false, 'can_delete' => false],
                'fees' => ['can_view' => true, 'can_add' => true, 'can_edit' => true, 'can_delete' => false],
                'expenses' => ['can_view' => true, 'can_add' => true, 'can_edit' => true, 'can_delete' => false],
                'pos' => ['can_view' => true, 'can_add' => true, 'can_edit' => true, 'can_delete' => false],
                'reports' => ['can_view' => true, 'can_add' => false, 'can_edit' => false, 'can_delete' => false],
                'analytics' => ['can_view' => true, 'can_add' => false, 'can_edit' => false, 'can_delete' => false],
                'profile' => ['can_view' => true, 'can_add' => false, 'can_edit' => true, 'can_delete' => false],
            ],
        ];

        foreach ($rolePresets as $roleName => $moduleMap) {
            $role = Role::firstOrCreate(['role_name' => $roleName]);

            foreach (self::CANONICAL_MODULES as $module) {
                $perm = $moduleMap[$module] ?? [
                    'can_view' => false,
                    'can_add' => false,
                    'can_edit' => false,
                    'can_delete' => false,
                ];

                RolePermission::updateOrCreate(
                    [
                        'role_id' => $role->id,
                        'module_name' => $module,
                    ],
                    [
                        'can_view' => (bool) $perm['can_view'],
                        'can_add' => (bool) $perm['can_add'],
                        'can_edit' => (bool) $perm['can_edit'],
                        'can_delete' => (bool) $perm['can_delete'],
                    ]
                );
            }
        }
    }
}
