<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Role;
use App\Models\RolePermission;
use Illuminate\Support\Facades\DB;

class RoleController extends Controller
{
    public function index()
    {
        $roles = Role::with('permissions')->get();
        return response()->json([
            'success' => true,
            'data' => $roles
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'role_name' => 'required|string|unique:roles,role_name',
            'permissions' => 'required|array',
            'permissions.*.module_name' => 'required|string',
            'permissions.*.can_view' => 'required|boolean',
            'permissions.*.can_add' => 'required|boolean',
            'permissions.*.can_edit' => 'required|boolean',
            'permissions.*.can_delete' => 'required|boolean',
        ]);

        try {
            DB::beginTransaction();

            $role = Role::create([
                'role_name' => $request->role_name
            ]);

            foreach ($request->permissions as $perm) {
                RolePermission::create([
                    'role_id' => $role->id,
                    'module_name' => $perm['module_name'],
                    'can_view' => $perm['can_view'],
                    'can_add' => $perm['can_add'],
                    'can_edit' => $perm['can_edit'],
                    'can_delete' => $perm['can_delete'],
                ]);
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Role created successfully',
                'data' => $role->load('permissions')
            ], 201);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Failed to create role: ' . $e->getMessage()
            ], 500);
        }
    }

    public function update(Request $request, int|string $id)
    {
        $role = Role::findOrFail($id);

        $request->validate([
            'role_name' => 'required|string|unique:roles,role_name,' . $role->id,
            'permissions' => 'required|array',
            'permissions.*.module_name' => 'required|string',
            'permissions.*.can_view' => 'required|boolean',
            'permissions.*.can_add' => 'required|boolean',
            'permissions.*.can_edit' => 'required|boolean',
            'permissions.*.can_delete' => 'required|boolean',
        ]);

        try {
            DB::beginTransaction();

            $role->update([
                'role_name' => $request->role_name
            ]);

            // Clear old permissions
            RolePermission::where('role_id', $role->id)->delete();

            // Insert new permissions
            foreach ($request->permissions as $perm) {
                RolePermission::create([
                    'role_id' => $role->id,
                    'module_name' => $perm['module_name'],
                    'can_view' => $perm['can_view'],
                    'can_add' => $perm['can_add'],
                    'can_edit' => $perm['can_edit'],
                    'can_delete' => $perm['can_delete'],
                ]);
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Role updated successfully',
                'data' => $role->load('permissions')
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Failed to update role: ' . $e->getMessage()
            ], 500);
        }
    }

    public function destroy(int|string $id)
    {
        $role = Role::findOrFail($id);
        
        if ($role->role_name === 'Super Admin') {
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete Super Admin role'
            ], 403);
        }

        if ($role->users()->count() > 0) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete role because it is assigned to users'
            ], 400);
        }

        $role->delete();

        return response()->json([
            'success' => true,
            'message' => 'Role deleted successfully'
        ]);
    }
}
