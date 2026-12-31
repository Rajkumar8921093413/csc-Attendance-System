<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckPermission
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next, string $module, string $action): Response
    {
        $user = $request->user();

        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Unauthenticated'], 401);
        }

        // Load the role and permissions
        $user->loadMissing('role.permissions');

        if (!$user->role) {
            return response()->json(['success' => false, 'message' => 'No role assigned to user'], 403);
        }

        // Super Admin bypass
        if (strtolower(trim((string) $user->role->role_name)) === 'super admin') {
            return $next($request);
        }

        $permissions = $user->role->permissions;
        
        $hasPermission = false;
        foreach ($permissions as $perm) {
            if ($perm->module_name === $module) {
                switch ($action) {
                    case 'view':
                        $hasPermission = $perm->can_view;
                        break;
                    case 'add':
                        $hasPermission = $perm->can_add;
                        break;
                    case 'edit':
                        $hasPermission = $perm->can_edit;
                        break;
                    case 'delete':
                        $hasPermission = $perm->can_delete;
                        break;
                }
                break;
            }
        }

        if (!$hasPermission) {
            return response()->json([
                'success' => false, 
                'message' => "You do not have permission to {$action} {$module}."
            ], 403);
        }

        return $next($request);
    }
}
