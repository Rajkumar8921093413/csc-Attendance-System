<?php
require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

// Force the session check_in to be 6 minutes ago
$session = \App\Models\BiometricSession::orderBy('id', 'desc')->first();
if ($session && $session->status === 'Open') {
    $session->check_in = \Carbon\Carbon::now()->subMinutes(6);
    $session->save();
    echo "Updated open session ID {$session->id} check_in to 6 mins ago.\n";
}

$req = new \Illuminate\Http\Request();
$req->replace(["student_id" => 3, "timestamp" => \Carbon\Carbon::now()->toIso8601String()]);
$ctrl = app(\App\Http\Controllers\BiometricController::class);
echo $ctrl->ping($req)->getContent();
echo "\n";
