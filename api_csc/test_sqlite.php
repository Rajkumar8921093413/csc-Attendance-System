<?php
require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$studentId = 3;
$date = "2026-07-09";
$openSession = \App\Models\BiometricSession::where('student_id', $studentId)
            ->where('session_date', $date)
            ->where('status', 'Open')
            ->first();
            
echo "With where('session_date', \$date): " . ($openSession ? $openSession->id : 'null') . "\n";

$openSession2 = \App\Models\BiometricSession::where('student_id', $studentId)
            ->whereDate('session_date', $date)
            ->where('status', 'Open')
            ->first();
            
echo "With whereDate('session_date', \$date): " . ($openSession2 ? $openSession2->id : 'null') . "\n";
