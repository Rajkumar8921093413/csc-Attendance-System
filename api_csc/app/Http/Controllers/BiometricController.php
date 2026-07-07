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
            'face_encoding' => 'nullable|string'
        ]);

        $student = Student::findOrFail($request->student_id);

        if ($request->has('fingerprint_template')) {
            $student->fingerprint_template = $request->fingerprint_template;
        }

        if ($request->has('face_encoding')) {
            $student->face_encoding = $request->face_encoding;
        }

        $student->save();

        return response()->json([
            'message' => 'Biometric templates enrolled successfully.',
            'student' => $student
        ], 200);
    }
    
    /**
     * Handle a biometric ping (Fingerprint/Face).
     */
    public function ping(Request $request)
    {
        $request->validate([
            'student_id' => 'required|exists:students,id',
            'timestamp' => 'required|date' // usually ISO string or Y-m-d H:i:s from device
        ]);

        $studentId = $request->student_id;
        $pingTime = Carbon::parse($request->timestamp);
        $date = $pingTime->toDateString();

        // Find an open session for today
        $openSession = BiometricSession::where('student_id', $studentId)
            ->where('session_date', $date)
            ->where('status', 'Open')
            ->first();

        if (!$openSession) {
            // Check-in (First punch)
            $session = BiometricSession::create([
                'student_id' => $studentId,
                'session_date' => $date,
                'check_in' => $pingTime,
                'status' => 'Open'
            ]);

            return response()->json([
                'message' => 'Check-in recorded successfully.',
                'action' => 'check_in',
                'session' => $session
            ], 200);
        } else {
            // Check-out (Second punch)
            $openSession->check_out = $pingTime;
            $openSession->status = 'Closed';
            $openSession->save();

            // Run the Batch Mapping Algorithm for this student's completed session
            $this->mapAttendanceToBatches($studentId, $openSession);

            return response()->json([
                'message' => 'Check-out recorded successfully. Attendance marked for mapped batches.',
                'action' => 'check_out',
                'session' => $openSession
            ], 200);
        }
    }

    /**
     * Map a completed biometric session to the student's enrolled batches.
     * Core Logic: 
     * - Identify overlapping batches.
     * - Require minimum 50% presence duration.
     * - Late grace period of 15 minutes.
     */
    private function mapAttendanceToBatches($studentId, BiometricSession $session)
    {
        $student = Student::with('batches')->find($studentId);
        if (!$student || $student->batches->isEmpty()) return;

        $checkIn = Carbon::parse($session->check_in);
        $checkOut = Carbon::parse($session->check_out);
        $totalPresentMinutes = $checkIn->diffInMinutes($checkOut);

        foreach ($student->batches as $batch) {
            if (!$batch->start_time || !$batch->end_time) continue;

            // Combine session date with batch time to get Carbon objects
            $batchStart = Carbon::parse($session->session_date . ' ' . $batch->start_time);
            $batchEnd = Carbon::parse($session->session_date . ' ' . $batch->end_time);
            
            $batchDuration = $batchStart->diffInMinutes($batchEnd);

            // Calculate overlap between (checkIn, checkOut) and (batchStart, batchEnd)
            $overlapStart = $checkIn->max($batchStart);
            $overlapEnd = $checkOut->min($batchEnd);
            
            if ($overlapStart < $overlapEnd) {
                // There is an overlap
                $overlapMinutes = $overlapStart->diffInMinutes($overlapEnd);
                
                // Rule: Must be present for at least 50% of the batch
                if ($overlapMinutes >= ($batchDuration * 0.5)) {
                    
                    // Rule: 15 minutes grace period for "Late"
                    $status = 'Present';
                    if ($checkIn->diffInMinutes($batchStart, false) < -15) {
                        // checkIn is > 15 mins after batchStart
                        $status = 'Late';
                    }

                    // Log the attendance for this specific batch
                    StudentAttendance::updateOrCreate(
                        [
                            'student_id' => $studentId,
                            'batch_id' => $batch->id,
                            'attendance_date' => $session->session_date
                        ],
                        [
                            'check_in' => $checkIn->format('H:i'),
                            'check_out' => $checkOut->format('H:i'),
                            'method' => 'Biometric',
                            'status' => $status
                        ]
                    );
                }
            }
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
        ]);

        // MOCK LOGIC: We will randomly pick an active student or return a specific one.
        // For testing the flow, let's just pick the first enrolled student.
        $student = Student::where('status', 'Active')->first();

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
