<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\StaffAttendance;
use App\Models\Staff;

class StaffAttendanceController extends Controller
{
    /**
     * Get the staff attendance sheet for a specific month.
     */
    public function sheet(Request $request)
    {
        $month = $request->input('month', date('Y-m')); // Format: YYYY-MM
        $search = $request->input('search');

        // Fetch active staff
        $staffQuery = Staff::where('status', 'Active');
        
        if ($search) {
            $staffQuery->where(function($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('staff_code', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('mobile', 'like', "%{$search}%");
            });
        }
        
        $staffMembers = $staffQuery->orderBy('name')->get();
        $staffIds = $staffMembers->pluck('id')->toArray();

        $year = substr($month, 0, 4);
        $monthNum = substr($month, 5, 2);
        
        $attendanceQuery = StaffAttendance::whereYear('attendance_date', $year)
                                          ->whereMonth('attendance_date', $monthNum)
                                          ->whereIn('staff_id', $staffIds);
                                          
        $attendances = $attendanceQuery->get();

        // Group attendance by staff_id and then by day (YYYY-MM-DD)
        $groupedAttendance = [];
        foreach ($attendances as $att) {
            $dateKey = is_object($att->attendance_date) ? $att->attendance_date->format('Y-m-d') : substr((string)$att->attendance_date, 0, 10);
            
            if (!isset($groupedAttendance[$att->staff_id])) {
                $groupedAttendance[$att->staff_id] = [];
            }
            $groupedAttendance[$att->staff_id][$dateKey] = $att;
        }

        return response()->json([
            'staff' => $staffMembers,
            'attendance' => $groupedAttendance,
            'month' => $month
        ]);
    }

    /**
     * Mark or update staff attendance for a specific date.
     */
    public function mark(Request $request)
    {
        $validated = $request->validate([
            'staff_id' => 'required|exists:staff,id',
            'attendance_date' => 'required|date',
            'status' => 'required|string|in:Present,Absent,Late,Half-day',
            'check_in' => 'nullable|date_format:H:i',
            'check_out' => 'nullable|date_format:H:i',
            'method' => 'nullable|string'
        ]);

        $settings = \App\Models\Setting::first();
        $unlockedDates = $settings && $settings->unlocked_attendance_dates ? $settings->unlocked_attendance_dates : [];
        
        $today = \Carbon\Carbon::now()->startOfDay();
        $attDate = \Carbon\Carbon::parse($validated['attendance_date'])->startOfDay();
        $dateStr = $attDate->format('Y-m-d');
        
        // Auto-lock past dates unless specifically unlocked
        if ($attDate->lt($today) && !in_array($dateStr, $unlockedDates)) {
            $user = auth()->user();
            if (!$user || !in_array($user->role->name, ['Owner', 'Admin'])) {
                return response()->json(['message' => 'Attendance is locked for this past date. Contact Admin to unlock.'], 403);
            }
        }

        $attendance = StaffAttendance::updateOrCreate(
            [
                'staff_id' => $validated['staff_id'],
                'attendance_date' => $validated['attendance_date']
            ],
            $validated
        );

        return response()->json($attendance, 201);
    }
}
