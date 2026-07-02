<?php
$key = 'AQ.Ab8RN6Jjzo5Hjrb6lBQyEauTwZDJ-YFCYwUAyPgnYMrWDpBX9Q';
$model = 'gemini-2.5-flash';
$url = 'https://generativelanguage.googleapis.com/v1beta/models/' . $model . ':generateContent?key=' . $key;
$contents = [
    ['role' => 'user', 'parts' => [['text' => 'Any absent students today?']]],
    ['role' => 'model', 'parts' => [['functionCall' => ['name' => 'get_absent_students', 'args' => ['date' => '2023-10-10']]]]],
    ['role' => 'function', 'parts' => [['functionResponse' => ['name' => 'get_absent_students', 'response' => ['result' => 'None']]]]]
];
$data = ['contents' => $contents];
$options = [
    'http' => [
        'header'  => "Content-Type: application/json\r\n",
        'method'  => 'POST',
        'content' => json_encode($data),
        'ignore_errors' => true
    ]
];
$context  = stream_context_create($options);
$result = file_get_contents($url, false, $context);
echo $result;
