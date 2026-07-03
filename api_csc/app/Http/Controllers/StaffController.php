<?php

namespace App\Http\Controllers;

use App\Models\Staff;
use Illuminate\Http\Request;

class StaffController extends Controller
{
    /**
     * Display a listing of the staff members.
     */
    public function index()
    {
        $staff = Staff::orderBy('id', 'asc')->get();
        return response()->json($staff);
    }

    /**
     * Store a newly created staff member in database.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:staff,email',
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
            'shift_time_from' => 'nullable|date_format:H:i',
            'shift_time_to' => 'nullable|date_format:H:i',
        ]);

        // Auto generate staff code
        $latestStaff = Staff::orderBy('id', 'desc')->first();
        $nextId = $latestStaff ? ($latestStaff->id + 1) : 1;
        $staffCode = 'CSC-STF-' . str_pad($nextId, 3, '0', STR_PAD_LEFT);

        $staff = Staff::create(array_merge($validated, [
            'staff_code' => $staffCode,
            'status' => 'active',
        ]));

        return response()->json($staff, 201);
    }

    /**
     * Display the specified staff member.
     */
    public function show($id)
    {
        $staff = Staff::with([
            'batches' => function ($query) {
                $query->with('package')->orderBy('id', 'desc');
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
    public function update(Request $request, $id)
    {
        $staff = Staff::findOrFail($id);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:staff,email,' . $staff->id,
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
            'shift_time_from' => 'nullable|date_format:H:i',
            'shift_time_to' => 'nullable|date_format:H:i',
        ]);

        $staff->update($validated);

        return response()->json($staff);
    }
}

