<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$aiToolsService = app(\App\Services\AIToolsService::class);
$tools = $aiToolsService->getToolsDeclaration();
$geminiService = app(\App\Services\GeminiService::class);

$contents = [
    [
        'role' => 'user',
        'parts' => [['text' => 'Any absent students today?']]
    ],
    [
        'role' => 'model',
        'parts' => [['functionCall' => ['name' => 'get_absent_students', 'args' => ['date' => '2023-10-10']]]]
    ],
    [
        'role' => 'function',
        'parts' => [[
            'functionResponse' => [
                'name' => 'get_absent_students',
                'response' => [
                    'name' => 'get_absent_students',
                    'content' => ['result' => 'None']
                ]
            ]
        ]]
    ]
];

$result = $geminiService->generateContent($contents, $tools);
echo json_encode($result);
