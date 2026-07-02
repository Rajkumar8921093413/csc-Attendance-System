<?php
$key = 'AQ.Ab8RN6Jjzo5Hjrb6lBQyEauTwZDJ-YFCYwUAyPgnYMrWDpBX9Q';
$models = ['gemini-2.5-flash', 'gemini-1.5-flash-latest'];

foreach ($models as $model) {
    $url = 'https://generativelanguage.googleapis.com/v1beta/models/' . $model . ':generateContent?key=' . $key;
    $data = ['contents' => [['parts' => [['text' => 'Hi']]]]];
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
    echo "$model: " . substr($result, 0, 100) . "\n";
}
