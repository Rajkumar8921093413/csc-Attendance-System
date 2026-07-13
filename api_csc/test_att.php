<?php
require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$studentId = 3;
$date = "2026-07-09";

$batchAttendance = \App\Models\StudentAttendance::where("student_id", $studentId)
            ->where("attendance_date", $date)
            ->first();
echo "Found Batch Attendance with where: " . ($batchAttendance ? $batchAttendance->id : "NONE") . "\n";

$batchAttendance2 = \App\Models\StudentAttendance::where("student_id", $studentId)
            ->whereDate("attendance_date", $date)
            ->first();
echo "Found Batch Attendance with whereDate: " . ($batchAttendance2 ? $batchAttendance2->id : "NONE") . "\n";

if ($batchAttendance2) {
    echo "Date stored as: " . $batchAttendance2->attendance_date . "\n";
}
