<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$request = Illuminate\Http\Request::create('/api/staff/1', 'PUT', [
    'name' => 'Venkadesh C', 
    'email' => 'venkadesh.c@example.com', 
    'mobile' => '9876543210', 
    'gender' => 'Male', 
    'dob' => '1996-03-22', 
    'department' => 'IT', 
    'designation' => 'Trainer', 
    'qualification' => 'B.E,', 
    'salary' => 75000, 
    'joining_date' => '2026-04-01', 
    'emergency_contact' => '+91 99887 76600', 
    'address' => 'Mayiladuthurai', 
    'shift_time_from' => '09:30', 
    'shift_time_to' => '18:30'
]);
$controller = new App\Http\Controllers\StaffController();
$response = $controller->update($request, 1);
echo $response->getContent();
