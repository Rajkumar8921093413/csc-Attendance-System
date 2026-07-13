<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Student;
use App\Models\StudentAttendance;
use Carbon\Carbon;

class ReportController extends Controller
{
    public function dashboard(Request $request)
    {
        $today = Carbon::today()->toDateString();
        $totalStudents = Student::where('status', 'Active')->count();

        // Count today's attendances
        $presentCount = StudentAttendance::whereDate('date', $today)->count();
        $absentCount = $totalStudents - $presentCount;

        // Get weekly attendance for the bar chart
        $weeklyData = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = Carbon::today()->subDays($i)->toDateString();
            $dayName = Carbon::today()->subDays($i)->format('D');
            
            $pCount = StudentAttendance::whereDate('date', $date)->count();
            
            $weeklyData[] = [
                'name' => $dayName,
                'present' => $pCount,
                'absent' => max(0, $totalStudents - $pCount)
            ];
        }

        // Get student-wise attendance overview (latest 10)
        $recentPunch = StudentAttendance::with('student')
            ->orderBy('id', 'desc')
            ->limit(10)
            ->get()
            ->map(function ($record) {
                return [
                    'id' => $record->id,
                    'student_name' => $record->student ? $record->student->first_name . ' ' . $record->student->last_name : 'Unknown',
                    'date' => $record->date,
                    'status' => 'Present', // since it's in the attendance table
                    'time_in' => $record->time_in,
                    'time_out' => $record->time_out
                ];
            });

        return response()->json([
            'overview' => [
                'total_students' => $totalStudents,
                'present_today' => $presentCount,
                'absent_today' => $absentCount,
                'avg_attendance' => $totalStudents > 0 ? round(($presentCount / $totalStudents) * 100, 1) : 0,
            ],
            'weekly_data' => $weeklyData,
            'recent_activity' => $recentPunch
        ], 200);
    }
}
