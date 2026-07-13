<?php
require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$studentId = 3;

// Delete all sessions for a clean slate
\App\Models\BiometricSession::where('student_id', $studentId)->delete();

$ctrl = app(\App\Http\Controllers\BiometricController::class);

// First ping (Check-in)
$ping1Time = \Carbon\Carbon::now()->subMinutes(12);
$req1 = new \Illuminate\Http\Request();
$req1->replace(["student_id" => $studentId, "timestamp" => $ping1Time->toIso8601String()]);
$resp1 = $ctrl->ping($req1)->getContent();
echo "Ping 1 (Should be check_in):\n";
echo $resp1 . "\n\n";

// Second ping (Check-out)
$ping2Time = \Carbon\Carbon::now()->subMinutes(6);
$req2 = new \Illuminate\Http\Request();
$req2->replace(["student_id" => $studentId, "timestamp" => $ping2Time->toIso8601String()]);
$resp2 = $ctrl->ping($req2)->getContent();
echo "Ping 2 (6 mins later, should be check_out):\n";
echo $resp2 . "\n\n";

// Third ping (Should ignore - Already checked out)
$ping3Time = \Carbon\Carbon::now();
$req3 = new \Illuminate\Http\Request();
$req3->replace(["student_id" => $studentId, "timestamp" => $ping3Time->toIso8601String()]);
$resp3 = $ctrl->ping($req3)->getContent();
echo "Ping 3 (6 mins later, should be ignored):\n";
echo $resp3 . "\n\n";
