<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$staff = App\Models\Staff::find(1);
if ($staff) {
    $staff->shift_time_from = '09:00:00';
    $staff->shift_time_to = '18:00:00';
    $staff->save();
    echo "Updated staff 1\n";
} else {
    echo "Staff 1 not found\n";
}
