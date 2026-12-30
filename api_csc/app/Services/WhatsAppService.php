<?php

namespace App\Services;

use App\Models\Batch;
use App\Models\DirectEnquiry;
use App\Models\Setting;
use App\Models\Student;
use App\Models\WhatsAppLog;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

class WhatsAppService
{
    public const DEFAULT_API_URL = 'http://180.179.15.197/v23.0';
    public const DEFAULT_PHONE_NUMBER_ID = '1040462359151663';
    public const DEFAULT_SENDER_NUMBER = '+91 75984 61840';
    public const DEFAULT_HEADER_LOGO_URL = 'https://admin-csc.ramsenterprises.com/csc-logo.png';

    /**
     * Load WhatsApp settings from DB with safe config('services.whatsapp.*') defaults.
     * Using config() ensures .env values continue working when `php artisan config:cache` is active on live.
     */
    public function getConfig(): array
    {
        $setting = Setting::first();
        $envCfg = config('services.whatsapp', []);

        $dbToken = $setting?->whatsapp_access_token ? trim((string) $setting->whatsapp_access_token) : '';
        $cfgToken = !empty($envCfg['access_token']) ? trim((string) $envCfg['access_token']) : '';
        $accessToken = $dbToken !== '' ? $dbToken : $cfgToken;

        $defaultUrl = $envCfg['api_url'] ?: self::DEFAULT_API_URL;
        $defaultPhoneId = $envCfg['phone_number_id'] ?: self::DEFAULT_PHONE_NUMBER_ID;
        $defaultSender = $envCfg['sender_number'] ?: self::DEFAULT_SENDER_NUMBER;
        $defaultLogo = $envCfg['header_logo_url'] ?: self::DEFAULT_HEADER_LOGO_URL;

        $hasBirthdayCol = Schema::hasTable('settings') && Schema::hasColumn('settings', 'whatsapp_auto_birthday_wish');

        return [
            'whatsapp_enabled' => $setting?->whatsapp_enabled ?? (bool) ($envCfg['enabled'] ?? true),
            'whatsapp_api_url' => rtrim((string) ($setting?->whatsapp_api_url ?: $defaultUrl), '/'),
            'whatsapp_phone_number_id' => trim((string) ($setting?->whatsapp_phone_number_id ?: $defaultPhoneId)),
            'whatsapp_access_token' => $accessToken,
            'whatsapp_sender_number' => trim((string) ($setting?->whatsapp_sender_number ?: $defaultSender)),
            'whatsapp_header_logo_url' => trim((string) ($setting?->whatsapp_header_logo_url ?: $defaultLogo)),
            'whatsapp_auto_direct_enquiry' => $setting?->whatsapp_auto_direct_enquiry ?? (bool) ($envCfg['auto_direct_enquiry'] ?? true),
            'whatsapp_auto_new_admission' => $setting?->whatsapp_auto_new_admission ?? (bool) ($envCfg['auto_new_admission'] ?? true),
            'whatsapp_auto_birthday_wish' => ($hasBirthdayCol && $setting?->whatsapp_auto_birthday_wish !== null)
                ? (bool) $setting->whatsapp_auto_birthday_wish
                : (bool) ($envCfg['auto_birthday_wish'] ?? false),
        ];
    }

    /**
     * Normalize Indian mobile numbers into international digits (91XXXXXXXXXX).
     */
    public function formatPhone(?string $raw): ?string
    {
        if ($raw === null) {
            return null;
        }

        $digits = preg_replace('/\D+/', '', $raw);
        if (!$digits) {
            return null;
        }

        $len = strlen($digits);
        if ($len === 10) {
            return '91' . $digits;
        }
        if ($len === 11 && str_starts_with($digits, '0')) {
            return '91' . substr($digits, 1);
        }
        if ($len >= 11 && $len <= 15) {
            return $digits;
        }

        return null;
    }

    /**
     * Sanitize template parameter to prevent Meta Error 132018 (newlines/tabs/multi-spaces).
     */
    public function sanitizeParam(?string $value): string
    {
        $clean = str_replace(["\r", "\n", "\t"], ' ', (string) ($value ?? ''));
        $clean = preg_replace('/\s{2,}/', ' ', $clean);
        $clean = trim((string) $clean);

        return $clean !== '' ? $clean : '-';
    }

    /**
     * Send an approved WhatsApp Cloud API v23.0 template with Image Header + 4 Body parameters.
     */
    public function sendTemplate(
        string $to,
        string $templateName,
        array $bodyParams,
        string $category = 'UTILITY',
        string $module = 'general',
        ?int $referenceId = null,
        ?string $referenceCode = null,
        ?string $recipientName = null,
        ?int $sentBy = null,
        bool $ignoreMasterDisabled = false
    ): array {
        $config = $this->getConfig();
        $formattedPhone = $this->formatPhone($to);

        // Normalize up to 4 body parameters cleanly
        $paramsList = [];
        foreach (array_values($bodyParams) as $param) {
            $paramsList[] = [
                'type' => 'text',
                'text' => $this->sanitizeParam((string) $param),
            ];
        }

        // Resolve header image parameter: prefer cached Meta Media ID (only 'id'), fallback cleanly to public URL (only 'link')
        $headerImageParam = $this->resolveHeaderImageParameter($config);

        $payload = [
            'messaging_product' => 'whatsapp',
            'recipient_type' => 'individual',
            'to' => $formattedPhone ?: trim($to),
            'type' => 'template',
            'template' => [
                'name' => $templateName,
                'language' => [
                    'code' => 'en',
                ],
                'components' => [
                    [
                        'type' => 'header',
                        'parameters' => [
                            [
                                'type' => 'image',
                                'image' => $headerImageParam,
                            ],
                        ],
                    ],
                    [
                        'type' => 'body',
                        'parameters' => $paramsList,
                    ],
                ],
            ],
            'biz_opaque_callback_data' => $referenceCode ?: $module,
        ];

        // Guard checks before making outbound HTTP request
        if (!$ignoreMasterDisabled && !$config['whatsapp_enabled']) {
            $this->writeLog($module, $referenceId, $referenceCode, $recipientName, $formattedPhone ?: $to, $templateName, $category, $payload, 'skipped', null, 'WhatsApp integration disabled in settings', $sentBy);
            return [
                'success' => false,
                'status' => 'skipped',
                'phone' => $formattedPhone ?: $to,
                'message_id' => null,
                'error' => 'WhatsApp integration is disabled in Settings.',
            ];
        }

        if (!$formattedPhone) {
            $this->writeLog($module, $referenceId, $referenceCode, $recipientName, $to, $templateName, $category, $payload, 'failed', null, 'Invalid recipient phone number', $sentBy);
            return [
                'success' => false,
                'status' => 'failed',
                'phone' => $to,
                'message_id' => null,
                'error' => 'Invalid phone number format (minimum 10 digits required).',
            ];
        }

        if (empty($config['whatsapp_access_token'])) {
            $this->writeLog($module, $referenceId, $referenceCode, $recipientName, $formattedPhone, $templateName, $category, $payload, 'failed', null, 'WhatsApp access token is not configured', $sentBy);
            return [
                'success' => false,
                'status' => 'failed',
                'phone' => $formattedPhone,
                'message_id' => null,
                'error' => 'WhatsApp Bearer Access Token is missing. Please configure it in Settings.',
            ];
        }

        $endpoint = "{$config['whatsapp_api_url']}/{$config['whatsapp_phone_number_id']}/messages";

        try {
            $response = Http::withToken($config['whatsapp_access_token'])
                ->acceptJson()
                ->asJson()
                ->connectTimeout(5)
                ->timeout(15)
                ->post($endpoint, $payload);

            $json = $response->json() ?? [];

            if ($response->successful()) {
                $messageId = $json['messages'][0]['id'] ?? null;
                $messageStatus = $json['messages'][0]['message_status'] ?? 'accepted';
                $this->writeLog($module, $referenceId, $referenceCode, $recipientName, $formattedPhone, $templateName, $category, $payload, 'sent', $messageId, null, $sentBy, $json);

                return [
                    'success' => true,
                    'status' => 'sent',
                    'message_status' => $messageStatus,
                    'phone' => $formattedPhone,
                    'message_id' => $messageId,
                    'error' => null,
                ];
            }

            $errorCode = $json['error']['code'] ?? null;
            if (isset($headerImageParam['id']) && in_array((int) $errorCode, [100, 131053], true)) {
                Cache::forget($this->headerMediaCacheKey($config));
            }

            $apiError = $json['error']['error_data']['details']
                ?? $json['error']['message']
                ?? $json['message']
                ?? ('HTTP ' . $response->status() . ': ' . substr($response->body(), 0, 300));

            $providerBody = is_array($json) && !empty($json) ? $json : ['raw_body' => substr($response->body(), 0, 1000)];
            $this->writeLog($module, $referenceId, $referenceCode, $recipientName, $formattedPhone, $templateName, $category, $payload, 'failed', null, $apiError, $sentBy, $providerBody);

            return [
                'success' => false,
                'status' => 'failed',
                'phone' => $formattedPhone,
                'message_id' => null,
                'error' => $apiError,
            ];
        } catch (\Throwable $e) {
            Log::warning('WhatsApp API exception: ' . $e->getMessage());
            $this->writeLog($module, $referenceId, $referenceCode, $recipientName, $formattedPhone, $templateName, $category, $payload, 'failed', null, $e->getMessage(), $sentBy);

            return [
                'success' => false,
                'status' => 'failed',
                'phone' => $formattedPhone,
                'message_id' => null,
                'error' => $e->getMessage(),
            ];
        }
    }

    /**
     * Send welcome WhatsApp message for a Direct Enquiry lead (and optionally Father / Guardian).
     */
    public function sendDirectEnquiryWelcome(
        DirectEnquiry $enquiry,
        ?int $sentBy = null,
        bool $alsoSendToParent = false
    ): array {
        $enquiry->loadMissing('interestedPackage');

        $rawPhone = $enquiry->mobile ?: $enquiry->father_guardian_mobile;
        $dateFormatted = Carbon::parse($enquiry->enquiry_date ?? now())->format('d M Y');
        $courseText = trim((string) ($enquiry->interested_course ?: $enquiry->interestedPackage?->package_name ?: ''));
        $sourceLower = strtolower(trim((string) $enquiry->enquiry_source));
        $visitVerb = ($sourceLower === '' || $sourceLower === 'walk-in') ? 'visiting' : 'contacting';

        $bodyMessage = $courseText !== ''
            ? "Thank you for {$visitVerb} CSC Computer Software College. Join our {$courseText} course for practical training, flexible batches, and affordable fees."
            : "Thank you for {$visitVerb} CSC Computer Software College. Join our career-focused IT courses for practical training, flexible batches, and affordable fees.";

        $bodyParams = [
            $enquiry->name,
            'Course Enquiry',
            $bodyMessage,
            "Enquiry {$enquiry->enquiry_code}, {$dateFormatted}",
        ];

        $result = $this->sendTemplate(
            to: (string) $rawPhone,
            templateName: 'csc_utility_update',
            bodyParams: $bodyParams,
            category: 'UTILITY',
            module: 'direct_enquiry',
            referenceId: $enquiry->id,
            referenceCode: $enquiry->enquiry_code,
            recipientName: $enquiry->name,
            sentBy: $sentBy
        );

        if ($alsoSendToParent && !empty($enquiry->father_guardian_mobile)) {
            $primaryFormatted = $this->formatPhone((string) $rawPhone);
            $parentFormatted = $this->formatPhone((string) $enquiry->father_guardian_mobile);

            if ($parentFormatted && $parentFormatted !== $primaryFormatted) {
                $parentResult = $this->sendTemplate(
                    to: (string) $enquiry->father_guardian_mobile,
                    templateName: 'csc_utility_update',
                    bodyParams: $bodyParams,
                    category: 'UTILITY',
                    module: 'direct_enquiry',
                    referenceId: $enquiry->id,
                    referenceCode: $enquiry->enquiry_code,
                    recipientName: $enquiry->father_guardian_name ?: ($enquiry->name . ' (Parent)'),
                    sentBy: $sentBy
                );
                $result['parent_result'] = $parentResult;
            }
        }

        return $result;
    }

    /**
     * Record a skipped WhatsApp log when user opted out per entry or globally.
     */
    public function logSkippedDirectEnquiry(DirectEnquiry $enquiry, string $reason, ?int $sentBy = null): array
    {
        $rawPhone = (string) ($enquiry->mobile ?: $enquiry->father_guardian_mobile ?: '');
        $formattedPhone = $this->formatPhone($rawPhone) ?: $rawPhone;

        $this->writeLog(
            'direct_enquiry',
            $enquiry->id,
            $enquiry->enquiry_code,
            $enquiry->name,
            $formattedPhone,
            'csc_utility_update',
            'UTILITY',
            null,
            'skipped',
            null,
            $reason,
            $sentBy
        );

        return [
            'success' => true,
            'status' => 'skipped',
            'phone' => $formattedPhone,
            'message_id' => null,
            'error' => $reason,
        ];
    }

    /**
     * Send admission confirmation WhatsApp message for a newly admitted student (and optionally Parent/Guardian).
     */
    public function sendNewAdmissionConfirmation(
        Student $student,
        ?int $sentBy = null,
        bool $alsoSendToParent = true
    ): array {
        $student->loadMissing(['package', 'batches']);

        $fullName = trim($student->first_name . ' ' . $student->last_name);
        $enrollRef = trim((string) ($student->enrollment_no ?: $student->student_code ?: ('STU-' . $student->id)));
        $packageName = trim((string) ($student->package?->package_name ?: ''));
        $batchNames = $student->batches->pluck('batch_name')->filter()->take(2)->implode(', ');
        $dateFormatted = Carbon::parse($student->created_at ?? now())->format('d M Y');

        if ($packageName !== '' && $batchNames !== '') {
            $bodyMessage = "Welcome to CSC Computer Software College. Your admission for {$packageName} in {$batchNames} is confirmed. Wishing you a successful learning journey.";
        } elseif ($packageName !== '') {
            $bodyMessage = "Welcome to CSC Computer Software College. Your admission for {$packageName} is confirmed. Wishing you a successful learning journey.";
        } else {
            $bodyMessage = 'Welcome to CSC Computer Software College. Your admission is confirmed. Wishing you a successful learning journey with us.';
        }

        $referenceText = $batchNames !== ''
            ? "Enroll No {$enrollRef}, {$batchNames}, {$dateFormatted}"
            : "Enroll No {$enrollRef}, {$dateFormatted}";

        $bodyParams = [
            $fullName,
            'Admission Confirmation',
            $bodyMessage,
            $referenceText,
        ];

        $rawStudentPhone = $student->mobile ?: $student->father_mobile ?: $student->guardian_mobile;

        $result = $this->sendTemplate(
            to: (string) $rawStudentPhone,
            templateName: 'csc_utility_update',
            bodyParams: $bodyParams,
            category: 'UTILITY',
            module: 'new_admission',
            referenceId: $student->id,
            referenceCode: $enrollRef,
            recipientName: $fullName,
            sentBy: $sentBy
        );

        if ($alsoSendToParent) {
            $rawParentPhone = $student->father_mobile ?: $student->guardian_mobile;
            if (!empty($rawParentPhone)) {
                $primaryFormatted = $this->formatPhone((string) $rawStudentPhone);
                $parentFormatted = $this->formatPhone((string) $rawParentPhone);

                if ($parentFormatted && $parentFormatted !== $primaryFormatted) {
                    $parentRecipientName = $student->father_name ?: $student->guardian_name ?: ($fullName . ' (Parent)');
                    $parentResult = $this->sendTemplate(
                        to: (string) $rawParentPhone,
                        templateName: 'csc_utility_update',
                        bodyParams: $bodyParams,
                        category: 'UTILITY',
                        module: 'new_admission',
                        referenceId: $student->id,
                        referenceCode: $enrollRef,
                        recipientName: $parentRecipientName,
                        sentBy: $sentBy
                    );
                    $result['parent_result'] = $parentResult;
                }
            }
        }

        return $result;
    }

    /**
     * Record a skipped WhatsApp log when admission WhatsApp is disabled globally or per entry.
     */
    public function logSkippedNewAdmission(Student $student, string $reason, ?int $sentBy = null): array
    {
        $fullName = trim($student->first_name . ' ' . $student->last_name);
        $enrollRef = trim((string) ($student->enrollment_no ?: $student->student_code ?: ('STU-' . $student->id)));
        $rawPhone = (string) ($student->mobile ?: $student->father_mobile ?: $student->guardian_mobile ?: '');
        $formattedPhone = $this->formatPhone($rawPhone) ?: $rawPhone;

        $this->writeLog(
            'new_admission',
            $student->id,
            $enrollRef,
            $fullName,
            $formattedPhone,
            'csc_utility_update',
            'UTILITY',
            null,
            'skipped',
            null,
            $reason,
            $sentBy
        );

        return [
            'success' => true,
            'status' => 'skipped',
            'phone' => $formattedPhone,
            'message_id' => null,
            'error' => $reason,
        ];
    }

    /**
     * Send automated or manual Batch Assignment WhatsApp notice via csc_utility_update.
     */
    public function sendBatchAssignmentNotice(Student $student, Batch $batch, ?int $sentBy = null): array
    {
        try {
            $batch->loadMissing(['course', 'trainer']);

            $rawPhone = (string) ($student->mobile ?: $student->father_mobile ?: $student->guardian_mobile ?: '');
            $fullName = trim($student->first_name . ' ' . $student->last_name) ?: 'Student';
            $enrollRef = trim((string) ($student->enrollment_no ?: $student->student_code ?: ('STU-' . $student->id)));
            $courseName = trim((string) ($batch->course?->course_name ?: $batch->batch_name ?: 'Course'));
            $trainerName = trim((string) ($batch->trainer?->name ?: 'CSC Faculty'));
            $roomText = trim((string) ($batch->room_name ?: ''));
            $startDateFormatted = $batch->start_date
                ? Carbon::parse($batch->start_date)->format('d M Y')
                : now()->format('d M Y');

            $fmtTime = static function (?string $t): string {
                if (!$t) return '';
                try {
                    return Carbon::parse($t)->format('h.i A');
                } catch (\Throwable) {
                    return str_replace(':', '.', substr(trim($t), 0, 5));
                }
            };

            $tStart = $fmtTime($batch->start_time);
            $tEnd = $fmtTime($batch->end_time);
            $timeSlot = ($tStart && $tEnd) ? "{$tStart} to {$tEnd}" : ($tStart ?: 'Scheduled Shift');

            $stripMetaUnsafe = static fn (string $v): string => str_replace(['|', '!', ':'], ['', '', ''], $v);

            $bodyMessage = "Your {$stripMetaUnsafe($courseName)} batch starts on {$startDateFormatted}, timing {$timeSlot}, trainer {$stripMetaUnsafe($trainerName)}"
                . ($roomText !== '' ? ", room {$stripMetaUnsafe($roomText)}." : '.');

            $bodyParams = [
                $this->sanitizeParam($stripMetaUnsafe($fullName)),
                'Batch Schedule Update',
                $this->sanitizeParam($bodyMessage),
                $this->sanitizeParam($stripMetaUnsafe("Enroll No {$enrollRef}, {$batch->batch_name}")),
            ];

            return $this->sendTemplate(
                to: $rawPhone,
                templateName: 'csc_utility_update',
                bodyParams: $bodyParams,
                category: 'UTILITY',
                module: 'batch_assignment',
                referenceId: $student->id,
                referenceCode: "{$batch->id}:{$enrollRef}",
                recipientName: $fullName,
                sentBy: $sentBy
            );
        } catch (\Throwable $e) {
            Log::warning('Batch assignment WhatsApp exception: ' . $e->getMessage());
            return [
                'success' => false,
                'status' => 'failed',
                'phone' => (string) ($student->mobile ?? ''),
                'message_id' => null,
                'error' => $e->getMessage(),
            ];
        }
    }

    /**
     * Send automated Happy Birthday WhatsApp wish using approved csc_greetings_offers template.
     */
    public function sendBirthdayWish(
        string $type,
        int $id,
        string $name,
        ?string $phone,
        ?string $code = null,
        ?int $sentBy = null,
        bool $forceResend = false
    ): array {
        $todayStr = Carbon::today()->toDateString();

        if (!$forceResend && Schema::hasTable('whatsapp_logs')) {
            $alreadySent = WhatsAppLog::where('module', 'birthday_wish')
                ->where('reference_id', $id)
                ->where('reference_code', 'like', $type . ':%')
                ->whereDate('created_at', $todayStr)
                ->whereIn('status', ['sent', 'delivered', 'read'])
                ->exists();

            if ($alreadySent) {
                return [
                    'success' => true,
                    'status' => 'already_sent',
                    'message' => 'Birthday wish already sent today',
                ];
            }
        }

        $formattedPhone = $this->formatPhone($phone);
        if (!$formattedPhone) {
            return [
                'success' => false,
                'status' => 'skipped',
                'error' => 'Valid mobile number missing',
            ];
        }

        $instituteName = Setting::first()?->institute_name ?: 'CSC Computer Software College';
        $stripMetaUnsafe = static fn (string $v): string => str_replace(['|', '!', ':'], ['', '', ''], $v);

        $cleanName = $this->sanitizeParam($stripMetaUnsafe($name));
        $cleanInstitute = $this->sanitizeParam($stripMetaUnsafe($instituteName));
        $cleanRefLabel = $this->sanitizeParam($stripMetaUnsafe($code ?: ($type === 'student' ? 'CSC Student' : 'CSC Family')));
        $referenceCode = $type . ':' . ($code ?: $id);

        $bodyParams = [
            $cleanName,
            'Happy Birthday',
            $this->sanitizeParam("Warm birthday wishes from {$cleanInstitute}, wishing you a wonderful year ahead filled with happiness, good health, and great success"),
            $cleanRefLabel,
        ];

        return $this->sendTemplate(
            to: $formattedPhone,
            templateName: 'csc_greetings_offers',
            bodyParams: $bodyParams,
            category: 'MARKETING',
            module: 'birthday_wish',
            referenceId: $id,
            referenceCode: $referenceCode,
            recipientName: $name,
            sentBy: $sentBy
        );
    }

    /**
     * Update whatsapp_logs from Meta Cloud API / Gateway delivery webhook payloads.
     */
    public function processWebhookPayload(array $payload): int
    {
        $statuses = [];

        // Standard Meta Cloud API webhook envelope
        foreach (($payload['entry'] ?? []) as $entry) {
            foreach (($entry['changes'] ?? []) as $change) {
                $valueStatuses = $change['value']['statuses'] ?? [];
                if (is_array($valueStatuses)) {
                    foreach ($valueStatuses as $st) {
                        if (is_array($st)) {
                            $statuses[] = $st;
                        }
                    }
                }
            }
        }

        // Direct statuses array fallback
        if (isset($payload['statuses']) && is_array($payload['statuses'])) {
            foreach ($payload['statuses'] as $st) {
                if (is_array($st)) {
                    $statuses[] = $st;
                }
            }
        }

        // Single flat status payload fallback
        if (isset($payload['id'], $payload['status'])) {
            $statuses[] = $payload;
        }

        $updatedCount = 0;

        foreach ($statuses as $st) {
            $wamid = $st['id'] ?? $st['message_id'] ?? null;
            $statusVal = strtolower((string) ($st['status'] ?? ''));
            if (!$wamid || !in_array($statusVal, ['sent', 'delivered', 'read', 'failed'], true)) {
                continue;
            }

            $log = WhatsAppLog::where('provider_message_id', $wamid)->first();
            if (!$log) {
                continue;
            }

            $errorDetail = $log->error_message;
            if ($statusVal === 'failed' && !empty($st['errors']) && is_array($st['errors'])) {
                $err0 = $st['errors'][0];
                $code = $err0['code'] ?? '';
                $title = $err0['title'] ?? $err0['message'] ?? 'Delivery failed';
                $details = $err0['error_data']['details'] ?? '';
                $errorDetail = trim(implode(' | ', array_filter([$code ? "Code {$code}" : '', $title, $details])));
            }

            $log->update([
                'status' => $statusVal,
                'error_message' => $errorDetail,
                'webhook_status_payload' => $st,
            ]);
            $updatedCount++;
        }

        return $updatedCount;
    }

    /**
     * Clear cached Meta Media ID for header logo (e.g. when Phone Number ID or Logo URL changes).
     */
    public function clearHeaderMediaCache(?array $config = null): void
    {
        $cfg = $config ?? $this->getConfig();
        Cache::forget($this->headerMediaCacheKey($cfg));
    }

    /**
     * Resolve template header image parameter.
     * Sends ONLY 'id' when Meta Media upload succeeds (avoids async CDN download failures 131053),
     * or falls back cleanly to ONLY 'link' (never both keys together).
     */
    private function headerMediaCacheKey(array $config): string
    {
        return 'wa_header_media_id_v1_' . md5(
            ($config['whatsapp_api_url'] ?? '') . '|' .
            ($config['whatsapp_phone_number_id'] ?? '') . '|' .
            ($config['whatsapp_header_logo_url'] ?? '')
        );
    }

    /**
     * Ensure header image fallback URL is never localhost or 127.0.0.1 (unreachable by Meta/Gateway).
     */
    private function sanitizePublicLogoUrl(?string $logoUrl): string
    {
        $trimmed = trim((string) $logoUrl);
        if ($trimmed === '') {
            return self::DEFAULT_HEADER_LOGO_URL;
        }

        $host = strtolower((string) (parse_url($trimmed, PHP_URL_HOST) ?? ''));
        if ($host === '' || $host === 'localhost' || $host === '127.0.0.1' || $host === '::1') {
            return self::DEFAULT_HEADER_LOGO_URL;
        }

        return $trimmed;
    }

    /**
     * Resolve header image parameter cleanly for both Localhost and Live environments:
     * 1. Upload local/public csc-logo.png to /{phone_number_id}/media and cache the Meta Media ID (15 days).
     * 2. Fall back strictly to a public non-localhost 'link' if media upload fails (never send both 'id' and 'link').
     */
    private function resolveHeaderImageParameter(array $config): array
    {
        $logoUrl = $config['whatsapp_header_logo_url'];
        $publicFallbackUrl = $this->sanitizePublicLogoUrl($logoUrl);
        $token = $config['whatsapp_access_token'];
        $phoneNumberId = $config['whatsapp_phone_number_id'];
        $apiUrl = $config['whatsapp_api_url'];

        if (empty($token) || empty($phoneNumberId) || empty($apiUrl)) {
            return ['link' => $publicFallbackUrl];
        }

        $cacheKey = $this->headerMediaCacheKey($config);
        $cachedId = Cache::get($cacheKey);
        if (is_string($cachedId) && $cachedId !== '') {
            return ['id' => $cachedId];
        }

        try {
            $imageBytes = null;
            $mime = 'image/png';
            $filename = 'csc-logo.png';

            $isDefaultLogo = str_contains($logoUrl, 'csc-logo.png');
            if ($isDefaultLogo) {
                $localPaths = [
                    public_path('csc-logo.png'),
                    base_path('../admin_csc/public/csc-logo.png'),
                ];
                foreach ($localPaths as $p) {
                    if ($p && is_file($p) && is_readable($p)) {
                        $imageBytes = file_get_contents($p);
                        break;
                    }
                }
            }

            if ($imageBytes === null && filter_var($publicFallbackUrl, FILTER_VALIDATE_URL)) {
                $dl = Http::connectTimeout(5)->timeout(8)->get($publicFallbackUrl);
                if ($dl->successful() && strlen($dl->body()) > 100) {
                    $imageBytes = $dl->body();
                    $mime = $dl->header('Content-Type') ?: 'image/png';
                    $filename = str_contains($mime, 'jpeg') || str_contains($mime, 'jpg') ? 'header.jpg' : 'header.png';
                }
            }

            if ($imageBytes !== null && strlen($imageBytes) > 100 && strlen($imageBytes) < 4800000) {
                $upload = Http::withToken($token)
                    ->connectTimeout(5)
                    ->timeout(15)
                    ->attach('file', $imageBytes, $filename, ['Content-Type' => $mime])
                    ->post("{$apiUrl}/{$phoneNumberId}/media", [
                        'messaging_product' => 'whatsapp',
                        'type' => $mime,
                    ]);

                $uploadedId = $upload->json('id');
                if ($upload->successful() && is_string($uploadedId) && $uploadedId !== '') {
                    Cache::put($cacheKey, $uploadedId, now()->addDays(15));
                    return ['id' => $uploadedId];
                }
            }
        } catch (\Throwable $e) {
            Log::warning('WhatsApp header media upload fallback to link: ' . $e->getMessage());
        }

        return ['link' => $publicFallbackUrl];
    }

    private function writeLog(
        string $module,
        ?int $referenceId,
        ?string $referenceCode,
        ?string $recipientName,
        string $recipientPhone,
        string $templateName,
        string $category,
        ?array $payload,
        string $status,
        ?string $providerMessageId,
        ?string $errorMessage,
        ?int $sentBy,
        ?array $providerResponse = null
    ): void {
        try {
            WhatsAppLog::create([
                'module' => $module,
                'reference_id' => $referenceId,
                'reference_code' => $referenceCode,
                'recipient_name' => $recipientName,
                'recipient_phone' => $recipientPhone,
                'template_name' => $templateName,
                'category' => $category,
                'payload' => $payload,
                'status' => $status,
                'provider_message_id' => $providerMessageId,
                'provider_response' => $providerResponse,
                'error_message' => $errorMessage,
                'sent_by' => $sentBy,
            ]);
        } catch (\Throwable $e) {
            Log::error('Failed to write WhatsAppLog: ' . $e->getMessage());
        }
    }
}
