<?php

use App\Models\Role;
use App\Models\RolePermission;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Safely ensure Admin & Super Admin roles receive full `pos` permissions on existing live DBs.
     */
    public function up(): void
    {
        $roles = Role::whereRaw('LOWER(role_name) IN (?, ?)', ['admin', 'super admin'])->get();
        if ($roles->isEmpty()) {
            return;
        }

        foreach ($roles as $role) {
            RolePermission::firstOrCreate(
                [
                    'role_id' => $role->id,
                    'module_name' => 'pos',
                ],
                [
                    'can_view' => true,
                    'can_add' => true,
                    'can_edit' => true,
                    'can_delete' => true,
                ]
            );
        }
    }

    /**
     * Keep existing live role permissions intact on rollback.
     */
    public function down(): void
    {
        // Intentionally left blank so customized role permissions are preserved.
    }
};
