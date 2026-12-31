<?php

namespace App\Http\Controllers;

use App\Models\Role;
use App\Models\RolePermission;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RoleController extends Controller
{
    public function index()
    {
        $roles = Role::with('permissions')
            ->withCount('users')
            ->orderBy('id', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $roles,
        ]);
    }

    public function show(int|string $id)
    {
        $role = Role::with('permissions')
            ->withCount('users')
            ->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $role,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'role_name' => 'required|string|max:100|unique:roles,role_name',
            'permissions' => 'required|array',
            'permissions.*.module_name' => 'required|string|max:100',
            'permissions.*.can_view' => 'required|boolean',
            'permissions.*.can_add' => 'required|boolean',
            'permissions.*.can_edit' => 'required|boolean',
            'permissions.*.can_delete' => 'required|boolean',
        ]);

        if (strtolower(trim($validated['role_name'])) === 'super admin') {
            return response()->json([
                'success' => false,
                'message' => 'Cannot create another Super Admin role.',
            ], 422);
        }

        try {
            DB::beginTransaction();

            $role = Role::create([
                'role_name' => trim($validated['role_name']),
            ]);

            foreach ($validated['permissions'] as $perm) {
                $canAdd = (bool) $perm['can_add'];
                $canEdit = (bool) $perm['can_edit'];
                $canDelete = (bool) $perm['can_delete'];
                $canView = (bool) $perm['can_view'] || $canAdd || $canEdit || $canDelete;

                RolePermission::create([
                    'role_id' => $role->id,
                    'module_name' => trim($perm['module_name']),
                    'can_view' => $canView,
                    'can_add' => $canAdd,
                    'can_edit' => $canEdit,
                    'can_delete' => $canDelete,
                ]);
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Role created successfully.',
                'data' => $role->load('permissions')->loadCount('users'),
            ], 201);
        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'success' => false,
                'message' => 'Failed to create role: ' . $e->getMessage(),
            ], 500);
        }
    }

    public function update(Request $request, int|string $id)
    {
        $role = Role::findOrFail($id);

        if (strtolower(trim((string) $role->role_name)) === 'super admin') {
            return response()->json([
                'success' => false,
                'message' => 'Super Admin role has locked full system access and cannot be modified.',
            ], 422);
        }

        $validated = $request->validate([
            'role_name' => 'required|string|max:100|unique:roles,role_name,' . $role->id,
            'permissions' => 'required|array',
            'permissions.*.module_name' => 'required|string|max:100',
            'permissions.*.can_view' => 'required|boolean',
            'permissions.*.can_add' => 'required|boolean',
            'permissions.*.can_edit' => 'required|boolean',
            'permissions.*.can_delete' => 'required|boolean',
        ]);

        if (strtolower(trim($validated['role_name'])) === 'super admin') {
            return response()->json([
                'success' => false,
                'message' => 'Cannot rename a custom role to Super Admin.',
            ], 422);
        }

        try {
            DB::beginTransaction();

            $role->update([
                'role_name' => trim($validated['role_name']),
            ]);

            RolePermission::where('role_id', $role->id)->delete();

            foreach ($validated['permissions'] as $perm) {
                $canAdd = (bool) $perm['can_add'];
                $canEdit = (bool) $perm['can_edit'];
                $canDelete = (bool) $perm['can_delete'];
                $canView = (bool) $perm['can_view'] || $canAdd || $canEdit || $canDelete;

                RolePermission::create([
                    'role_id' => $role->id,
                    'module_name' => trim($perm['module_name']),
                    'can_view' => $canView,
                    'can_add' => $canAdd,
                    'can_edit' => $canEdit,
                    'can_delete' => $canDelete,
                ]);
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Role updated successfully.',
                'data' => $role->load('permissions')->loadCount('users'),
            ]);
        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'success' => false,
                'message' => 'Failed to update role: ' . $e->getMessage(),
            ], 500);
        }
    }

    public function destroy(int|string $id)
    {
        $role = Role::findOrFail($id);

        if (strtolower(trim((string) $role->role_name)) === 'super admin') {
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete the Super Admin system role.',
            ], 422);
        }

        $assignedUsersCount = $role->users()->count();
        if ($assignedUsersCount > 0) {
            return response()->json([
                'success' => false,
                'message' => "Cannot delete role \"{$role->role_name}\" because it is assigned to {$assignedUsersCount} user(s).",
            ], 422);
        }

        DB::transaction(function () use ($role) {
            $role->permissions()->delete();
            $role->delete();
        });

        return response()->json([
            'success' => true,
            'message' => 'Role deleted successfully.',
        ]);
    }
}
