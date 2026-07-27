<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$staffList = App\Models\Staff::all();
foreach ($staffList as $staff) {
    if (!$staff->shift_time_from) {
        $staff->shift_time_from = '09:00:00';
    }
    if (!$staff->shift_time_to) {
        $staff->shift_time_to = '18:00:00';
    }
    $staff->save();
}
echo "Updated all staff with default shift timings\n";
