$settings = \App\Models\Setting::first();
if (!$settings) $settings = new \App\Models\Setting();

// Test 1: Add a legacy string date
$settings->unlocked_attendance_dates = ['2026-09-01'];
$settings->save();

// Test 2: Toggle it (Lock it) using the logic
$rawDates = $settings->unlocked_attendance_dates;
$dateStr = '2026-09-01';
$newDates = [];
$isActive = false;
foreach ($rawDates as $item) {
    if (is_string($item)) {
        if ($item === $dateStr) { $isActive = true; } else { $newDates[] = $item; }
    }
}
echo "Is Active (String format)? " . ($isActive ? 'Yes' : 'No') . "\n";

// Test 3: Unlock it (Object format)
$now = \Carbon\Carbon::now();
$newDates[] = ['date' => '2026-09-05', 'expires_at' => $now->addHour()->toIso8601String()];
$settings->unlocked_attendance_dates = $newDates;
$settings->save();

// Test 4: Check if it's active
$rawDates = $settings->unlocked_attendance_dates;
$unlockedDates = [];
foreach ($rawDates as $item) {
    if (is_string($item)) {
        $unlockedDates[] = $item;
    } else if (is_array($item) && isset($item['date'])) {
        if (!isset($item['expires_at']) || \Carbon\Carbon::parse($item['expires_at'])->isFuture()) {
            $unlockedDates[] = $item['date'];
        }
    }
}
echo "Active Dates (After unlock): " . json_encode($unlockedDates) . "\n";

// Test 5: Check after expiry
$newDates = [];
$newDates[] = ['date' => '2026-09-05', 'expires_at' => \Carbon\Carbon::now()->subHour()->toIso8601String()];
$settings->unlocked_attendance_dates = $newDates;
$settings->save();

$rawDates = $settings->unlocked_attendance_dates;
$unlockedDates = [];
foreach ($rawDates as $item) {
    if (is_string($item)) {
        $unlockedDates[] = $item;
    } else if (is_array($item) && isset($item['date'])) {
        if (!isset($item['expires_at']) || \Carbon\Carbon::parse($item['expires_at'])->isFuture()) {
            $unlockedDates[] = $item['date'];
        }
    }
}
echo "Active Dates (After expiry): " . json_encode($unlockedDates) . "\n";
