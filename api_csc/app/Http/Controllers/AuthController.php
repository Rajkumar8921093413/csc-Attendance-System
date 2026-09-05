<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|string',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid credentials'
            ], 401);
        }

        if (strtolower($user->status) !== 'active') {
            return response()->json([
                'success' => false,
                'message' => 'Your account is disabled'
            ], 403);
        }

        $token = $user->createToken('auth_token')->plainTextToken;

        // Load role and permissions
        $user->load('role.permissions');

        return response()->json([
            'success' => true,
            'message' => 'Login successful',
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role ? $user->role->role_name : null,
                'permissions' => $user->role ? $user->role->permissions : []
            ]
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Logged out successfully'
        ]);
    }

    public function me(Request $request)
    {
        $user = $request->user()->load('role.permissions');
        return response()->json([
            'success' => true,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role ? $user->role->role_name : null,
                'permissions' => $user->role ? $user->role->permissions : []
            ]
        ]);
    }

    public function updateCredentials(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'email' => 'required|email|unique:users,email,' . $user->id,
            'current_password' => 'nullable|string',
            'new_password' => 'nullable|string|min:6',
        ]);

        // If trying to change password, verify current password
        if (!empty($validated['new_password'])) {
            if (empty($validated['current_password'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'Current password is required to set a new password.'
                ], 400);
            }

            if (!Hash::check($validated['current_password'], $user->password)) {
                return response()->json([
                    'success' => false,
                    'message' => 'The provided current password does not match our records.'
                ], 400);
            }

            $user->password = Hash::make($validated['new_password']);
        }

        $oldEmail = $user->email;
        $user->email = $validated['email'];
        $user->save();

        // If this user is also a Staff member, update their staff email to keep them in sync
        if ($oldEmail !== $validated['email']) {
            $staff = \App\Models\Staff::where('user_id', $user->id)->first();
            if ($staff) {
                // Must ensure the new email doesn't clash with another staff member
                $staffCollision = \App\Models\Staff::where('email', $validated['email'])->where('id', '!=', $staff->id)->exists();
                if (!$staffCollision) {
                    $staff->email = $validated['email'];
                    $staff->save();
                }
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Credentials updated successfully',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role ? $user->role->role_name : null,
            ]
        ]);
    }
}
