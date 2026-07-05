<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\StudentAttendance;
use App\Models\Student;
use Illuminate\Support\Facades\DB;

class AttendanceController extends Controller
{
    public function index(Request $request)
    {
        $query = StudentAttendance::with(['student', 'batch']);

        if ($request->filled('date')) {
            $query->whereDate('attendance_date', $request->date);
        }
        
        if ($request->filled('batch_id')) {
            $query->where('batch_id', $request->batch_id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        $sortField = $request->input('sort_by', 'created_at');
        $sortOrder = $request->input('sort_order', 'desc');
        $query->orderBy($sortField, $sortOrder);

        $limit = $request->input('limit', 100);
        return response()->json($query->paginate($limit));
    }

    public function mark(Request $request)
    {
        $validated = $request->validate([
            'student_id' => 'required|exists:students,id',
            'batch_id' => 'required|exists:batches,id',
            'attendance_date' => 'required|date',
            'status' => 'required|string|in:Present,Absent,Late,Half-day',
            'check_in' => 'nullable|date_format:H:i',
            'check_out' => 'nullable|date_format:H:i',
            'method' => 'nullable|string'
        ]);

        $attendance = StudentAttendance::updateOrCreate(
            [
                'student_id' => $validated['student_id'],
                'attendance_date' => $validated['attendance_date']
            ],
            $validated
        );

        // Load relations for response
        $attendance->load(['student', 'batch']);

        return response()->json($attendance, 201);
    }

    public function analytics(Request $request)
    {
        $date = $request->input('date', date('Y-m-d'));

        // Analytics based on specific date (default today)
        $query = StudentAttendance::whereDate('attendance_date', $date);

        $totalMarked = (clone $query)->count();
        $present = (clone $query)->whereIn('status', ['Present', 'Late'])->count();
        $absent = (clone $query)->where('status', 'Absent')->count();
        $late = (clone $query)->where('status', 'Late')->count();

        // Count active students who belong to active batches to get expected attendance
        // This is a simplified way to estimate total expected students today.
        $expectedStudents = Student::where('status', 'Active')->count();

        $attendancePercentage = $expectedStudents > 0 
            ? round(($present / $expectedStudents) * 100, 2) 
            : 0;

        return response()->json([
            'date' => $date,
            'total_marked' => $totalMarked,
            'expected_students' => $expectedStudents,
            'present' => $present,
            'absent' => $absent,
            'late' => $late,
            'attendance_percentage' => $attendancePercentage
        ]);
    }
}
