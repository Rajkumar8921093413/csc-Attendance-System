<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$request = \Illuminate\Http\Request::create('/api/chat', 'POST', [
    'message' => 'Are there any students absent today?',
    'history' => []
]);

$controller = app(\App\Http\Controllers\GeminiController::class);
$response = $controller->chat($request);

echo $response->getContent();
