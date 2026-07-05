<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;

class CloseBiometricSessions extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'attendance:close-sessions';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Closes missing check-outs and marks students absent for remaining batches';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $date = date('Y-m-d');
        
        // Find all open sessions for today (Check-in but no check-out)
        $openSessions = \App\Models\BiometricSession::where('status', 'Open')
            ->where('session_date', '<=', $date)
            ->get();

        foreach ($openSessions as $session) {
            $session->status = 'Absent'; // They didn't complete the day
            $session->save();

            $student = \App\Models\Student::with('batches')->find($session->student_id);
            if (!$student) continue;

            // Since they didn't check out, we consider them Absent for ALL their batches that day
            foreach ($student->batches as $batch) {
                \App\Models\StudentAttendance::updateOrCreate(
                    [
                        'student_id' => $session->student_id,
                        'batch_id' => $batch->id,
                        'attendance_date' => $session->session_date
                    ],
                    [
                        'check_in' => \Carbon\Carbon::parse($session->check_in)->format('H:i'),
                        'method' => 'Biometric',
                        'status' => 'Absent'
                    ]
                );
            }
        }

        $this->info("Successfully closed {$openSessions->count()} missing sessions as Absent.");
    }
}
