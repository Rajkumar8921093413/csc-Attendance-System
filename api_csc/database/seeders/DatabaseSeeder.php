<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database safely and idempotently.
     */
    public function run(): void
    {
        $this->call([
            RolesAndPermissionsSeeder::class,
        ]);

        if (User::count() === 0) {
            $superAdminRole = Role::where('role_name', 'Super Admin')->first();
            if ($superAdminRole) {
                User::firstOrCreate(
                    ['email' => 'superadmin'],
                    [
                        'name' => 'Super Admin',
                        'password' => Hash::make('password'),
                        'role_id' => $superAdminRole->id,
                        'status' => 'active',
                    ]
                );
            }
        }
    }
}
