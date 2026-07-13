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
        
        if ($request->filled('student_id')) {
            $query->where('student_id', $request->student_id);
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

    public function sheet(Request $request)
    {
        $month = $request->input('month', date('Y-m')); // Format: YYYY-MM
        $batchId = $request->input('batch_id');
        $search = $request->input('search');
        $limit = $request->input('limit', 20);

        // Fetch active students, optionally filtered by batch
        $studentsQuery = Student::with('batches')->where('status', 'Active');
        
        if ($batchId) {
            $studentsQuery->whereHas('batches', function ($q) use ($batchId) {
                $q->where('batches.id', $batchId);
            });
        }
        
        if ($search) {
            $studentsQuery->where(function($q) use ($search) {
                $q->where('first_name', 'like', "%{$search}%")
                  ->orWhere('last_name', 'like', "%{$search}%")
                  ->orWhere('enrollment_no', 'like', "%{$search}%")
                  ->orWhere('common_ent_no', 'like', "%{$search}%")
                  ->orWhere('student_code', 'like', "%{$search}%");
            });
        }
        
        $paginatedStudents = $studentsQuery->orderBy('first_name')->paginate($limit);
        $studentIds = $paginatedStudents->pluck('id')->toArray();

        // Fetch all attendance for this month for the paginated students
        $attendanceQuery = StudentAttendance::where('attendance_date', 'like', $month . '%')
                                            ->whereIn('student_id', $studentIds);
        if ($batchId) {
            $attendanceQuery->where('batch_id', $batchId);
        }
        $attendances = $attendanceQuery->get();

        // Group attendance by student_id and then by day (YYYY-MM-DD)
        $groupedAttendance = [];
        foreach ($attendances as $att) {
            if (!isset($groupedAttendance[$att->student_id])) {
                $groupedAttendance[$att->student_id] = [];
            }
            $groupedAttendance[$att->student_id][$att->attendance_date] = [
                'status' => $att->status,
                'check_in' => $att->check_in,
                'check_out' => $att->check_out,
            ];
        }

        // Prepare final payload
        $result = [];
        foreach ($paginatedStudents as $student) {
            $result[] = [
                'id' => $student->id,
                'name' => trim($student->first_name . ' ' . $student->last_name),
                'student_code' => $student->student_code,
                'enrollment_no' => $student->enrollment_no,
                'common_ent_no' => $student->common_ent_no,
                'photo' => $student->photo,
                'attendance' => $groupedAttendance[$student->id] ?? (object)[]
            ];
        }

        return response()->json([
            'data' => $result,
            'current_page' => $paginatedStudents->currentPage(),
            'last_page' => $paginatedStudents->lastPage(),
            'total' => $paginatedStudents->total()
        ]);
    }
}
