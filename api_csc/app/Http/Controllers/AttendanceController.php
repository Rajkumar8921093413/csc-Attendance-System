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
        $present = (clone $query)->whereNotNull('check_out')->whereNotNull('check_in')->whereIn('status', ['Present', 'Late'])->count();
        
        // Absent is explicitly 'Absent' OR those missing checkout
        $absent = (clone $query)->where(function($q) {
            $q->where('status', 'Absent')
              ->orWhereNull('check_out')
              ->orWhereNull('check_in');
        })->count();
        
        $late = (clone $query)->whereNotNull('check_out')->whereNotNull('check_in')->where('status', 'Late')->count();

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

        $year = substr($month, 0, 4);
        $monthNum = substr($month, 5, 2);
        $attendanceQuery = StudentAttendance::whereYear('attendance_date', $year)
                                            ->whereMonth('attendance_date', $monthNum)
                                            ->whereIn('student_id', $studentIds);
        if ($batchId) {
            $attendanceQuery->where('batch_id', $batchId);
        }
        $attendances = $attendanceQuery->get();

        // Group attendance by student_id and then by day (YYYY-MM-DD)
        $groupedAttendance = [];
        foreach ($attendances as $att) {
            $dateKey = is_object($att->attendance_date) ? $att->attendance_date->format('Y-m-d') : substr((string)$att->attendance_date, 0, 10);
            
            if (!isset($groupedAttendance[$att->student_id])) {
                $groupedAttendance[$att->student_id] = [];
            }
            $calculatedStatus = $att->status;
            if (empty($att->check_in) || empty($att->check_out)) {
                $calculatedStatus = 'Absent';
            }

            $groupedAttendance[$att->student_id][$dateKey] = [
                'status' => $calculatedStatus,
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

    public function logs(Request $request)
    {
        $query = Student::with(['package', 'batches'])->where('status', 'Active');

        if ($request->has('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('first_name', 'like', "%{$search}%")
                  ->orWhere('last_name', 'like', "%{$search}%")
                  ->orWhere('enrollment_no', 'like', "%{$search}%")
                  ->orWhere('common_ent_no', 'like', "%{$search}%");
            });
        }

        if ($request->has('batch_id') && !empty($request->input('batch_id'))) {
            $batchId = $request->input('batch_id');
            $query->whereHas('batches', function ($q) use ($batchId) {
                $q->where('batches.id', $batchId);
            });
        }

        $students = $query->orderBy('first_name')->paginate(15);
        $date = $request->input('date', date('Y-m-d'));

        // Pre-fetch attendance for these students on this specific date
        $studentIds = $students->pluck('id')->toArray();
        $attendances = StudentAttendance::whereIn('student_id', $studentIds)
                                        ->whereDate('attendance_date', $date)
                                        ->get()
                                        ->keyBy('student_id');
                                        
        // Also pre-fetch biometric sessions for fallback
        $biometricSessions = \App\Models\BiometricSession::whereIn('student_id', $studentIds)
                                        ->whereDate('session_date', $date)
                                        ->get()
                                        ->keyBy('student_id');

        // Transform the response to match the list view structure
        $students->getCollection()->transform(function ($student) use ($attendances, $biometricSessions, $date) {
            $att = $attendances->get($student->id);
            $bioSession = $biometricSessions->get($student->id);
            
            $calcStatus = 'Absent';
            $checkIn = null;
            $checkOut = null;
            $batchName = null;

            if ($att) {
                $checkIn = $att->check_in;
                $checkOut = $att->check_out;
                
                if (!empty($checkIn)) {
                    $calcStatus = $att->status ?: 'Present'; // Keep original status (e.g., Late, Present)
                }
                
                // If the attendance record has a batch, use it. Otherwise default to student's first batch.
                if ($att->batch) {
                    $batchName = $att->batch->batch_name;
                }
            } else if ($bioSession) {
                // Fallback to biometric center session if no batch attendance exists
                $checkIn = is_object($bioSession->check_in) ? $bioSession->check_in->toIso8601String() : $bioSession->check_in;
                $checkOut = $bioSession->check_out ? (is_object($bioSession->check_out) ? $bioSession->check_out->toIso8601String() : $bioSession->check_out) : null;
                $calcStatus = 'Present'; // Checked into center
            }
            
            if (!$batchName && $student->batches->isNotEmpty()) {
                $batchName = $student->batches->first()->batch_name;
            }

            return [
                'id' => $att ? $att->id : ($bioSession ? 'bio_' . $bioSession->id : 'student_' . $student->id),
                'student_id' => $student->id,
                'student_name' => trim($student->first_name . ' ' . $student->last_name),
                'enrollment_no' => $student->enrollment_no,
                'common_ent_no' => $student->common_ent_no,
                'package_name' => $student->package ? $student->package->package_name : null,
                'batch_name' => $batchName,
                'check_in' => $checkIn,
                'check_out' => $checkOut,
                'status' => $calcStatus,
                'attendance_date' => $date,
            ];
        });

        return response()->json($students);
    }
}
