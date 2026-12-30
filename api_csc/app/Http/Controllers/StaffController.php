<?php

namespace App\Http\Controllers;

use App\Models\Staff;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

class StaffController extends Controller
{
    /**
     * Display a listing of the staff members.
     */
    public function list(Request $request)
    {
        $query = Staff::with(['user.role', 'courses:id,course_name'])
            ->select('id', 'name', 'staff_code', 'shift_time_from', 'shift_time_to', 'status', 'user_id')
            ->whereRaw("LOWER(COALESCE(status, 'active')) = 'active'");
        if ($request->has('search')) {
            $query->where('name', 'like', '%' . $request->input('search') . '%');
        }
        $staff = $query->orderBy('name', 'asc')->limit(1000)->get();
        return response()->json($staff);
    }

    public function index(Request $request)
    {
        $query = Staff::with(['user.role', 'courses:id,course_name'])->orderBy('id', 'asc');
        
        if ($request->has('search')) {
            $search = $request->input('search');
            $query->where('name', 'like', "%{$search}%")
                  ->orWhere('staff_code', 'like', "%{$search}%");
        }

        $staff = $query->paginate(15);
        return response()->json($staff);
    }

    /**
     * Store a newly created staff member in database.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:staff,email|unique:users,email',
            'mobile' => 'required|string|max:255',
            'gender' => 'required|string|max:255',
            'dob' => 'required|date',
            'department' => 'required|string|max:255',
            'designation' => 'required|string|max:255',
            'qualification' => 'required|string|max:255',
            'experience' => 'nullable|string|max:255',
            'salary' => 'required|numeric|min:0',
            'joining_date' => 'required|date',
            'emergency_contact' => 'required|string|max:255',
            'address' => 'required|string',
            'shift_time_from' => 'required|date_format:H:i',
            'shift_time_to' => 'required|date_format:H:i',
            'role_id' => 'required|exists:roles,id',
            'course_ids' => 'nullable|array',
            'course_ids.*' => 'integer|exists:courses,id',
        ]);

        try {
            DB::beginTransaction();

            // Create User Account
            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => Hash::make('password'), // default password
                'role_id' => $validated['role_id'],
                'status' => 'active'
            ]);

            // Auto generate staff code
            $latestStaff = Staff::orderBy('id', 'desc')->first();
            $nextId = $latestStaff ? ($latestStaff->id + 1) : 1;
            $staffCode = 'CSC-STF-' . str_pad($nextId, 3, '0', STR_PAD_LEFT);

            $hasCourses = $request->has('course_ids');
            $courseIds = $validated['course_ids'] ?? [];
            unset($validated['role_id'], $validated['course_ids']);

            $staff = Staff::create(array_merge($validated, [
                'user_id' => $user->id,
                'staff_code' => $staffCode,
                'status' => 'active',
            ]));

            if ($hasCourses) {
                $staff->courses()->sync($courseIds);
            }

            DB::commit();

            return response()->json($staff->load(['user.role', 'courses:id,course_name']), 201);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Error creating staff', 'error' => $e->getMessage()], 500);
        }
    }

    /**
     * Display the specified staff member.
     */
    public function show(int|string $id)
    {
        $staff = Staff::with([
            'user.role',
            'courses:id,course_name',
            'batches' => function ($query) {
                $query->with('course')->orderBy('id', 'desc');
            },
            'attendance' => function ($query) {
                $query->orderBy('attendance_date', 'desc')->take(30);
            }
        ])->findOrFail($id);

        return response()->json($staff);
    }

    /**
     * Update the specified staff member in database.
     */
    public function update(Request $request, int|string $id)
    {
        $staff = Staff::findOrFail($id);
        
        $userUniqueRule = $staff->user_id ? '|unique:users,email,' . $staff->user_id : '|unique:users,email';

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:staff,email,' . $staff->id . $userUniqueRule,
            'mobile' => 'required|string|max:255',
            'gender' => 'required|string|max:255',
            'dob' => 'required|date',
            'department' => 'required|string|max:255',
            'designation' => 'required|string|max:255',
            'qualification' => 'required|string|max:255',
            'experience' => 'nullable|string|max:255',
            'salary' => 'required|numeric|min:0',
            'joining_date' => 'required|date',
            'emergency_contact' => 'required|string|max:255',
            'address' => 'sometimes|required|string',
            'shift_time_from' => 'sometimes|required|date_format:H:i',
            'shift_time_to' => 'sometimes|required|date_format:H:i',
            'role_id' => 'sometimes|required|exists:roles,id',
            'course_ids' => 'nullable|array',
            'course_ids.*' => 'integer|exists:courses,id',
        ]);

        try {
            DB::beginTransaction();

            $role_id = $validated['role_id'] ?? null;
            $hasCourses = $request->has('course_ids');
            $courseIds = $validated['course_ids'] ?? [];
            unset($validated['role_id'], $validated['course_ids']);

            $staff->update($validated);

            if ($hasCourses) {
                $staff->courses()->sync($courseIds);
            }

            if ($staff->user_id) {
                $user = User::find($staff->user_id);
                if ($user) {
                    $userUpdate = [
                        'name' => $validated['name'] ?? $user->name,
                        'email' => $validated['email'] ?? $user->email,
                    ];
                    if ($role_id) {
                        $userUpdate['role_id'] = $role_id;
                    }
                    $user->update($userUpdate);
                }
            } else if ($role_id) {
                // Legacy staff might not have a user, create one
                $user = User::create([
                    'name' => $staff->name,
                    'email' => $staff->email,
                    'password' => Hash::make('password'),
                    'role_id' => $role_id,
                    'status' => 'active'
                ]);
                $staff->update(['user_id' => $user->id]);
            }

            DB::commit();

            return response()->json($staff->load(['user.role', 'courses:id,course_name']));
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Error updating staff', 'error' => $e->getMessage()], 500);
        }
    }

    /**
     * Admin forcefully changes staff username and password.
     */
    public function updateStaffCredentials(Request $request, int|string $id)
    {
        $staff = Staff::findOrFail($id);

        $validated = $request->validate([
            'email' => 'required|email|unique:staff,email,' . $staff->id,
            'password' => 'nullable|string|min:6',
        ]);

        try {
            DB::beginTransaction();

            $oldEmail = $staff->email;
            $staff->email = $validated['email'];
            $staff->save();

            if ($staff->user_id) {
                $user = User::find($staff->user_id);
                if ($user) {
                    $userUniqueRule = 'unique:users,email,' . $user->id;
                    $request->validate([
                        'email' => $userUniqueRule
                    ]);

                    $user->email = $validated['email'];
                    if (!empty($validated['password'])) {
                        $user->password = Hash::make($validated['password']);
                    }
                    $user->save();
                }
            } else {
                // If staff has no user account, maybe they shouldn't be here, but just in case
                if (!empty($validated['password'])) {
                    $user = User::create([
                        'name' => $staff->name,
                        'email' => $staff->email,
                        'password' => Hash::make($validated['password']),
                        'role_id' => 2, // fallback role
                        'status' => 'active'
                    ]);
                    $staff->user_id = $user->id;
                    $staff->save();
                }
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Staff credentials updated successfully.',
                'staff' => $staff->load('user.role')
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            DB::rollBack();
            return response()->json(['message' => 'Validation error', 'errors' => $e->errors()], 422);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Error updating staff credentials', 'error' => $e->getMessage()], 500);
        }
    }
}

