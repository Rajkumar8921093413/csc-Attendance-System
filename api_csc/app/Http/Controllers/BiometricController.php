<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\BiometricSession;
use App\Models\StudentAttendance;
use App\Models\Student;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;

class BiometricController extends Controller
{
    /**
     * Enroll a student's biometrics.
     */
    public function enroll(Request $request)
    {
        $request->validate([
            'student_id' => 'required|exists:students,id',
            'fingerprint_template' => 'nullable|string',
            'face_encoding' => 'nullable|string',
            'device_user_id' => 'nullable|string'
        ]);

        $student = Student::findOrFail($request->student_id);

        if ($request->has('fingerprint_template')) {
            $student->fingerprint_template = $request->fingerprint_template;
        }

        if ($request->has('face_encoding')) {
            $student->face_encoding = $request->face_encoding;
        }

        if ($request->has('device_user_id')) {
            $student->device_user_id = $request->device_user_id;
        }

        $student->save();

        return response()->json([
            'message' => 'Biometric templates enrolled successfully.',
            'student' => $student
        ], 200);
    }
    
    /**
     * Get all students with enrolled faces for the Kiosk.
     */
    public function getEnrolledFaces(Request $request)
    {
        $students = Student::whereNotNull('face_encoding')
            ->where('status', 'Active')
            ->select('id', 'student_code', 'first_name', 'last_name', 'face_encoding')
            ->get();
            
        return response()->json($students);
    }

    /**
     * Get all biometric center sessions (fallback for when no batch is active).
     */
    public function sessions(Request $request)
    {
        $query = BiometricSession::query();
        
        if ($request->filled('student_id')) {
            $query->where('student_id', $request->student_id);
        }
        
        $query->orderBy('session_date', 'desc')->orderBy('check_in', 'desc');
        
        $limit = $request->input('limit', 100);
        return response()->json($query->paginate($limit));
    }

    /**
     * Handle bulk upload of offline ZK attendance logs (.dat or .txt)
     */
    public function uploadAttlog(Request $request)
    {
        $request->validate([
            'file' => 'required|file|max:5120' // 5MB max
        ]);

        $file = $request->file('file');
        $content = file_get_contents($file->getRealPath());
        $lines = explode("\n", $content);
        
        $processedCount = 0;
        $successCount = 0;
        $failedLines = [];

        foreach ($lines as $line) {
            $line = trim($line);
            if (empty($line)) continue;

            // Typical ZK attlog format:
            // Device_User_ID \t Date_Time \t Status \t Verify_Type
            // Example: 8    2026-07-29 09:15:00    0    1
            // Splitting by any whitespace (spaces or tabs)
            $parts = preg_split('/\s+/', $line);
            
            if (count($parts) >= 3) {
                $deviceUserId = $parts[0];
                $datePart = $parts[1];
                $timePart = $parts[2];
                $timestamp = $datePart . ' ' . $timePart;
                
                try {
                    // Create an internal ping request and re-use the ping logic
                    $pingRequest = new Request([
                        'device_user_id' => $deviceUserId,
                        'timestamp' => $timestamp
                    ]);
                    
                    // We must resolve the student manually as ping expects a student_id
                    $stu = Student::where('device_user_id', $deviceUserId)
                                  ->orWhere('student_code', $deviceUserId)
                                  ->first();
                    
                    if ($stu) {
                        $pingRequest->merge(['student_id' => $stu->id]);
                        
                        // Call ping internally (we must bypass validation error response if we call it directly, 
                        // so it's better to just extract the core logic or instantiate a new controller)
                        $this->ping($pingRequest);
                        $successCount++;
                    } else {
                        $failedLines[] = "Unknown ID: " . $deviceUserId;
                    }
                } catch (\Exception $e) {
                    Log::error("Failed to process attlog line: " . $line . " Error: " . $e->getMessage());
                    $failedLines[] = "Error processing: " . $line;
                }
                $processedCount++;
            }
        }

        return response()->json([
            'message' => 'Attendance log processed successfully.',
            'total_lines' => $processedCount,
            'success_count' => $successCount,
            'failed_count' => count($failedLines),
            'failed_samples' => array_slice($failedLines, 0, 5)
        ], 200);
    }

    /**
     * Handle a biometric ping (Fingerprint/Face).
     */
    public function ping(Request $request)
    {
        // Support ZK device hardware ping using device_user_id or student_code without touching existing live logic
        if (!$request->filled('student_id') && $request->filled('device_user_id')) {
            $stu = Student::where('device_user_id', $request->device_user_id)
                          ->orWhere('student_code', $request->device_user_id)
                          ->first();
            if ($stu) {
                $request->merge(['student_id' => $stu->id]);
            }
        }

        $request->validate([
            'student_id' => 'required|exists:students,id',
            'timestamp' => 'required|date' // usually ISO string or Y-m-d H:i:s from device
        ]);

        $studentId = $request->student_id;
        $pingTime = Carbon::parse($request->timestamp);
        $date = $pingTime->toDateString();

        $student = Student::with('batches')->find($studentId);
        $activeBatch = null;

        if ($student && $student->batches->isNotEmpty()) {
            foreach ($student->batches as $batch) {
                if (!$batch->start_time || !$batch->end_time) continue;
                
                $batchStart = Carbon::parse($date . ' ' . $batch->start_time);
                $batchEnd = Carbon::parse($date . ' ' . $batch->end_time);
                
                // Allow check-in up to 30 mins early
                $windowStart = $batchStart->copy()->subMinutes(30);
                
                if ($pingTime->between($windowStart, $batchEnd)) {
                    $activeBatch = $batch;
                    break;
                }
            }
        }

        // 1. Check for ANY open Batch Attendance for today (check_out is null)
        $openBatchAttendance = StudentAttendance::where('student_id', $studentId)
            ->whereDate('attendance_date', $date)
            ->whereNull('check_out')
            ->orderBy('id', 'desc')
            ->first();
            
        if ($openBatchAttendance) {
            $checkInTime = Carbon::parse($date . ' ' . $openBatchAttendance->check_in);
            if ($pingTime->diffInMinutes($checkInTime, true) < 5) {
                return response()->json([
                    'message' => 'Already checked in. Please wait 5 minutes.',
                    'action' => 'ignored',
                    'attendance' => $openBatchAttendance
                ], 200);
            }
            $openBatchAttendance->check_out = $pingTime->format('H:i');
            $openBatchAttendance->save();
            return response()->json([
                'message' => "Checked out of Batch: " . ($openBatchAttendance->batch ? $openBatchAttendance->batch->batch_name : ''),
                'action' => 'check_out',
                'attendance' => $openBatchAttendance
            ], 200);
        }

        // 2. Check for ANY open Biometric Session for today (status is Open)
        $openSession = BiometricSession::where('student_id', $studentId)
            ->whereDate('session_date', $date)
            ->where('status', 'Open')
            ->orderBy('id', 'desc')
            ->first();

        if ($openSession) {
            $checkInTime = Carbon::parse($openSession->check_in);
            if ($pingTime->diffInMinutes($checkInTime, true) < 5) {
                return response()->json([
                    'message' => 'Already checked in. Please wait 5 minutes.',
                    'action' => 'ignored',
                    'session' => $openSession
                ], 200);
            }
            $openSession->check_out = $pingTime;
            $openSession->status = 'Closed';
            $openSession->save();
            return response()->json([
                'message' => 'Check-out recorded successfully.',
                'action' => 'check_out',
                'session' => $openSession
            ], 200);
        }

        // 3. Since there are NO open attendances, this is a NEW CHECK-IN.
        if ($activeBatch) {
            $existingAttendance = StudentAttendance::where('student_id', $studentId)
                ->where('batch_id', $activeBatch->id)
                ->whereDate('attendance_date', $date)
                ->first();
                
            if ($existingAttendance) {
                // Already completed this batch today, ignore or fallback to session
                $activeBatch = null;
            } else {
                $batchStart = Carbon::parse($date . ' ' . $activeBatch->start_time);
                $status = 'Present';
                if ($pingTime->diffInMinutes($batchStart, false) < -15) {
                    $status = 'Late';
                }
                $attendance = StudentAttendance::create([
                    'student_id' => $studentId,
                    'batch_id' => $activeBatch->id,
                    'attendance_date' => $date,
                    'check_in' => $pingTime->format('H:i'),
                    'method' => 'Biometric',
                    'status' => $status
                ]);
                return response()->json([
                    'message' => "Checked into Batch: {$activeBatch->batch_name}",
                    'action' => 'check_in',
                    'attendance' => $attendance
                ], 200);
            }
        }
        
        // 4. Fallback to Center Session (BiometricSession) Check-in
        if (!$activeBatch) {
            // Optional: Check if they already have a closed session today to prevent multiple check-ins
            $closedSession = BiometricSession::where('student_id', $studentId)
                ->whereDate('session_date', $date)
                ->where('status', 'Closed')
                ->first();
                
            if ($closedSession) {
                return response()->json([
                    'message' => 'Already checked out for today.',
                    'action' => 'ignored', // Treats it like a cooldown block so UI doesn't say Check-in
                    'session' => $closedSession
                ], 200);
            }

            $session = BiometricSession::create([
                'student_id' => $studentId,
                'session_date' => $date,
                'check_in' => $pingTime,
                'status' => 'Open'
            ]);
            return response()->json([
                'message' => 'Check-in recorded successfully. No active batch found.',
                'action' => 'check_in',
                'session' => $session
            ], 200);
        }
    }

    /**
     * Mock Face Matcher for Development (Option A).
     * In production, this would send the image to a Python microservice.
     */
    public function matchFace(Request $request)
    {
        $request->validate([
            'image' => 'required|string', // Base64 image
            'student_id' => 'nullable|exists:students,id'
        ]);

        if ($request->has('student_id') && $request->student_id) {
            $student = Student::find($request->student_id);
        } else {
            // MOCK LOGIC fallback for mobile Kiosk where user isn't selected
            $student = Student::where('status', 'Active')->first();
        }

        if (!$student) {
            return response()->json([
                'success' => false,
                'message' => 'No active students found in the database to match.',
            ], 404);
        }

        // Simulate network/processing delay
        usleep(500000); // 0.5 seconds

        // Automatically trigger a ping for this student
        // We simulate the ping logic here internally
        $pingRequest = new Request();
        $pingRequest->replace([
            'student_id' => $student->id,
            'timestamp' => Carbon::now()->toIso8601String()
        ]);
        
        $pingResponse = $this->ping($pingRequest);
        $pingData = json_decode($pingResponse->getContent(), true);

        return response()->json([
            'success' => true,
            'message' => 'Face matched successfully!',
            'student' => $student,
            'ping_result' => $pingData
        ]);
    }
}
