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

        $settings = \App\Models\Setting::first();
        $rawDates = $settings && $settings->unlocked_attendance_dates ? $settings->unlocked_attendance_dates : [];
        $unlockedDates = [];
        $now = \Carbon\Carbon::now();
        foreach ($rawDates as $item) {
            if (is_string($item)) {
                $unlockedDates[] = $item;
            } else if (is_array($item) && isset($item['date'])) {
                if (!isset($item['expires_at']) || \Carbon\Carbon::parse($item['expires_at'])->isFuture()) {
                    $unlockedDates[] = $item['date'];
                }
            }
        }

        $user = auth()->user();
        $userRole = $user && $user->role ? ($user->role->role_name ?? $user->role->name) : '';

        return response()->json([
            'staff' => $staffMembers,
            'attendance' => $groupedAttendance,
            'month' => $month,
            'unlocked_dates' => $unlockedDates,
            'user_role' => $userRole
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
        $rawDates = $settings && $settings->unlocked_attendance_dates ? $settings->unlocked_attendance_dates : [];
        $unlockedDates = [];
        $now = \Carbon\Carbon::now();
        foreach ($rawDates as $item) {
            if (is_string($item)) {
                $unlockedDates[] = $item;
            } else if (is_array($item) && isset($item['date'])) {
                if (!isset($item['expires_at']) || \Carbon\Carbon::parse($item['expires_at'])->isFuture()) {
                    $unlockedDates[] = $item['date'];
                }
            }
        }
        
        $today = \Carbon\Carbon::now()->startOfDay();
        $attDate = \Carbon\Carbon::parse($validated['attendance_date'])->startOfDay();
        $dateStr = $attDate->format('Y-m-d');
        
        // Auto-lock past dates unless specifically unlocked
        if ($attDate->lt($today) && !in_array($dateStr, $unlockedDates)) {
            return response()->json(['message' => 'Attendance is locked for this past date. Please unlock the date first.'], 403);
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

    /**
     * Toggle the lock status of a specific date.
     */
    public function unlockDate(Request $request)
    {
        $validated = $request->validate([
            'date' => 'required|date_format:Y-m-d'
        ]);

        $user = auth()->user();
        if (!$user || !in_array($user->role->role_name ?? $user->role->name, ['Owner', 'Admin', 'Super Admin'])) {
            return response()->json(['message' => 'Unauthorized. Only Admins can unlock dates.'], 403);
        }

        $settings = \App\Models\Setting::first();
        if (!$settings) {
            $settings = new \App\Models\Setting();
        }

        $rawDates = $settings->unlocked_attendance_dates ?: [];
        $dateStr = $validated['date'];
        $now = \Carbon\Carbon::now();

        $isActive = false;
        $newDates = [];
        
        foreach ($rawDates as $item) {
            if (is_string($item)) {
                if ($item === $dateStr) {
                    $isActive = true;
                } else {
                    $newDates[] = $item;
                }
            } else if (is_array($item) && isset($item['date'])) {
                if ($item['date'] === $dateStr) {
                    if (!isset($item['expires_at']) || \Carbon\Carbon::parse($item['expires_at'])->isFuture()) {
                        $isActive = true;
                    }
                } else {
                    // Only keep it if it hasn't expired yet
                    if (!isset($item['expires_at']) || \Carbon\Carbon::parse($item['expires_at'])->isFuture()) {
                        $newDates[] = $item;
                    }
                }
            }
        }

        if ($isActive) {
            $message = 'Date locked successfully';
            $isLocked = true;
        } else {
            $newDates[] = [
                'date' => $dateStr,
                'expires_at' => $now->addHour()->toIso8601String()
            ];
            $message = 'Date unlocked for 1 hour';
            $isLocked = false;
        }

        $settings->unlocked_attendance_dates = $newDates;
        $settings->save();

        $activeArray = [];
        foreach ($newDates as $item) {
            if (is_string($item)) $activeArray[] = $item;
            else if (is_array($item)) $activeArray[] = $item['date'];
        }

        return response()->json([
            'message' => $message,
            'is_locked' => $isLocked,
            'unlocked_dates' => $activeArray
        ]);
    }
}
