<?php
require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$studentId = 3;
$date = "2026-07-09";
$openSession = \App\Models\BiometricSession::where("student_id", $studentId)
            ->whereDate("session_date", $date)
            ->where("status", "Open")
            ->first();
echo "Found ID with whereDate: " . ($openSession ? $openSession->id : "NONE") . "\n";

$allOpen = \App\Models\BiometricSession::where("student_id", $studentId)->where("status", "Open")->get();
echo "All Open Sessions for student:\n";
foreach($allOpen as $s) {
    echo "ID: {$s->id}, session_date: {$s->session_date}\n";
}
