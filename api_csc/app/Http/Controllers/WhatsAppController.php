<?php

namespace App\Http\Controllers;

use App\Models\DirectEnquiry;
use App\Models\Setting;
use App\Models\Student;
use App\Models\StudentLead;
use App\Models\WhatsAppLog;
use App\Services\WhatsAppService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;

class WhatsAppController extends Controller
{
    public function __construct(private WhatsAppService $whatsAppService)
    {
    }

    /**
     * Get full WhatsApp configuration with masked Bearer Token for Settings page.
     */
    public function getConfig()
    {
        $config = $this->whatsAppService->getConfig();
        $token = $config['whatsapp_access_token'];
        $hasToken = !empty($token);
        $masked = '';

        if ($hasToken) {
            $len = strlen($token);
            $masked = $len > 10
                ? substr($token, 0, 4) . str_repeat('*', min(20, $len - 8)) . substr($token, -4)
                : str_repeat('*', $len);
        }

        return response()->json([
            'success' => true,
            'config' => [
                'whatsapp_enabled' => (bool) $config['whatsapp_enabled'],
                'whatsapp_api_url' => $config['whatsapp_api_url'],
                'whatsapp_phone_number_id' => $config['whatsapp_phone_number_id'],
                'whatsapp_sender_number' => $config['whatsapp_sender_number'],
                'whatsapp_header_logo_url' => $config['whatsapp_header_logo_url'],
                'whatsapp_auto_direct_enquiry' => (bool) $config['whatsapp_auto_direct_enquiry'],
                'whatsapp_auto_new_admission' => (bool) $config['whatsapp_auto_new_admission'],
                'whatsapp_auto_birthday_wish' => (bool) ($config['whatsapp_auto_birthday_wish'] ?? false),
                'has_token' => $hasToken,
                'masked_token' => $masked,
                'webhook_url' => url('/api/whatsapp/webhook'),
                'webhook_verify_token' => (string) config('services.whatsapp.webhook_verify_token', 'csc_whatsapp_verify'),
            ],
        ]);
    }

    /**
     * Lightweight defaults endpoint for staff/counselors without requiring full Settings permission.
     */
    public function getDefaults()
    {
        $config = $this->whatsAppService->getConfig();

        return response()->json([
            'success' => true,
            'whatsapp_enabled' => (bool) $config['whatsapp_enabled'],
            'whatsapp_auto_direct_enquiry' => (bool) $config['whatsapp_auto_direct_enquiry'],
            'whatsapp_auto_new_admission' => (bool) $config['whatsapp_auto_new_admission'],
            'whatsapp_auto_birthday_wish' => (bool) ($config['whatsapp_auto_birthday_wish'] ?? false),
            'whatsapp_sender_number' => $config['whatsapp_sender_number'],
        ]);
    }

    /**
     * Update WhatsApp configuration in settings table.
     */
    public function updateConfig(Request $request)
    {
        $validated = $request->validate([
            'whatsapp_enabled' => 'required|boolean',
            'whatsapp_auto_direct_enquiry' => 'required|boolean',
            'whatsapp_auto_new_admission' => 'nullable|boolean',
            'whatsapp_auto_birthday_wish' => 'nullable|boolean',
            'whatsapp_api_url' => 'required|string|max:255',
            'whatsapp_phone_number_id' => 'required|string|max:100',
            'whatsapp_sender_number' => 'nullable|string|max:50',
            'whatsapp_header_logo_url' => 'required|url|max:500',
            'whatsapp_access_token' => 'nullable|string',
        ]);

        $oldConfig = $this->whatsAppService->getConfig();

        $setting = Setting::first();
        if (!$setting) {
            $setting = Setting::create([
                'institute_name' => 'Computer Software College',
            ]);
        }

        $setting->whatsapp_enabled = (bool) $validated['whatsapp_enabled'];
        $setting->whatsapp_auto_direct_enquiry = (bool) $validated['whatsapp_auto_direct_enquiry'];
        $setting->whatsapp_auto_new_admission = array_key_exists('whatsapp_auto_new_admission', $validated)
            ? (bool) $validated['whatsapp_auto_new_admission']
            : ($setting->whatsapp_auto_new_admission ?? true);
        if (Schema::hasTable('settings') && Schema::hasColumn('settings', 'whatsapp_auto_birthday_wish')) {
            $setting->whatsapp_auto_birthday_wish = array_key_exists('whatsapp_auto_birthday_wish', $validated)
                ? (bool) $validated['whatsapp_auto_birthday_wish']
                : ($setting->whatsapp_auto_birthday_wish ?? false);
        }
        $setting->whatsapp_api_url = rtrim(trim($validated['whatsapp_api_url']), '/');
        $setting->whatsapp_phone_number_id = trim($validated['whatsapp_phone_number_id']);
        $setting->whatsapp_sender_number = trim((string) ($validated['whatsapp_sender_number'] ?? WhatsAppService::DEFAULT_SENDER_NUMBER));
        $setting->whatsapp_header_logo_url = trim($validated['whatsapp_header_logo_url']);

        // Preserve existing token if input left blank in Settings UI
        if (!empty($validated['whatsapp_access_token'])) {
            $setting->whatsapp_access_token = trim($validated['whatsapp_access_token']);
        }

        $setting->save();

        // Invalidate old and new header media IDs whenever gateway credentials/logo change
        $this->whatsAppService->clearHeaderMediaCache($oldConfig);
        $this->whatsAppService->clearHeaderMediaCache($this->whatsAppService->getConfig());

        return $this->getConfig();
    }

    /**
     * Send a live test WhatsApp template message using stored credentials.
     */
    public function testMessage(Request $request)
    {
        $validated = $request->validate([
            'test_phone' => 'required|string|max:25',
            'template_name' => 'nullable|string|in:csc_utility_update,csc_greetings_offers',
        ]);

        $template = $validated['template_name'] ?? 'csc_utility_update';
        $category = $template === 'csc_greetings_offers' ? 'MARKETING' : 'UTILITY';

        $bodyParams = $template === 'csc_greetings_offers'
            ? [
                'Admin User',
                'Greetings & Special Offer!',
                'This is a live test greeting from CSC Computer Software College WhatsApp Gateway.',
                'Contact: +91 75984 61840',
            ]
            : [
                'Admin User',
                'System Test Notification',
                'Your CSC Computer Software College WhatsApp Business API integration is connected and working properly.',
                'Tested on ' . now()->format('d M Y, h:i A'),
            ];

        $result = $this->whatsAppService->sendTemplate(
            to: $validated['test_phone'],
            templateName: $template,
            bodyParams: $bodyParams,
            category: $category,
            module: 'test',
            referenceId: null,
            referenceCode: 'TEST-' . now()->format('His'),
            recipientName: 'Test Recipient',
            sentBy: $request->user()?->id,
            ignoreMasterDisabled: true
        );

        return response()->json([
            'success' => $result['success'],
            'message' => $result['success']
                ? 'Test WhatsApp message sent successfully to ' . $result['phone']
                : ('Failed to send test WhatsApp message: ' . ($result['error'] ?? 'Unknown error')),
            'whatsapp' => $result,
        ], $result['success'] ? 200 : 422);
    }

    /**
     * Fetch paginated WhatsApp delivery logs.
     */
    public function logs(Request $request)
    {
        $query = WhatsAppLog::orderByDesc('id');

        if ($request->filled('module') && $request->module !== 'All') {
            $query->where('module', $request->module);
        }
        if ($request->filled('status') && $request->status !== 'All') {
            $query->where('status', $request->status);
        }

        $perPage = min(max((int) $request->input('per_page', 25), 1), 200);

        return response()->json([
            'success' => true,
            'logs' => $query->paginate($perPage),
        ]);
    }

    /**
     * Public Meta / Gateway Webhook Verification (GET /api/whatsapp/webhook).
     */
    public function verifyWebhook(Request $request)
    {
        $mode = $request->query('hub_mode') ?? $request->query('hub.mode');
        $token = $request->query('hub_verify_token') ?? $request->query('hub.verify_token');
        $challenge = $request->query('hub_challenge') ?? $request->query('hub.challenge');

        $expectedToken = (string) config('services.whatsapp.webhook_verify_token', 'csc_whatsapp_verify');

        if ($mode === 'subscribe' && $token === $expectedToken && $challenge !== null) {
            return response((string) $challenge, 200)->header('Content-Type', 'text/plain');
        }

        return response()->json(['success' => false, 'message' => 'Webhook verification failed'], 403);
    }

    /**
     * Public Meta / Gateway Webhook Receiver (POST /api/whatsapp/webhook).
     * Captures async delivery receipts and failure reasons (e.g. 131053, 131042, 131026).
     */
    public function receiveWebhook(Request $request)
    {
        $updated = $this->whatsAppService->processWebhookPayload($request->all());

        return response()->json([
            'success' => true,
            'updated_logs' => $updated,
        ], 200);
    }

    /**
     * Send automated birthday WhatsApp wish for a single Student, School Lead, or Direct Enquiry.
     */
    public function sendBirthdayWish(Request $request)
    {
        $validated = $request->validate([
            'type' => 'required|string|in:student,school_lead,direct_enquiry',
            'id' => 'required|integer|min:1',
            'force_resend' => 'nullable|boolean',
        ]);

        $type = $validated['type'];
        $id = (int) $validated['id'];
        $forceResend = (bool) ($validated['force_resend'] ?? false);

        $name = '';
        $phone = null;
        $code = null;

        if ($type === 'student') {
            $record = Student::find($id);
            if (!$record) {
                return response()->json(['success' => false, 'message' => 'Student record not found.'], 404);
            }
            $name = trim(($record->first_name ?? '') . ' ' . ($record->last_name ?? ''));
            $phone = $record->mobile ?: ($record->father_mobile ?: $record->guardian_mobile);
            $code = $record->enrollment_no ?: ($record->student_code ?: ('STU-' . $record->id));
        } elseif ($type === 'school_lead') {
            $record = StudentLead::find($id);
            if (!$record) {
                return response()->json(['success' => false, 'message' => 'School lead record not found.'], 404);
            }
            $name = trim((string) ($record->name ?? ''));
            $phone = $record->student_mobile_number ?: $record->father_guardian_mobile;
            $code = $record->admit_card_number ?: ('LEAD-' . $record->id);
        } else {
            $record = DirectEnquiry::find($id);
            if (!$record) {
                return response()->json(['success' => false, 'message' => 'Direct enquiry record not found.'], 404);
            }
            $name = trim((string) ($record->name ?? ''));
            $phone = $record->mobile ?: $record->father_guardian_mobile;
            $code = $record->enquiry_code ?: ('ENQ-' . $record->id);
        }

        if ($name === '') {
            $name = 'Student';
        }

        $result = $this->whatsAppService->sendBirthdayWish(
            type: $type,
            id: $id,
            name: $name,
            phone: $phone,
            code: $code,
            sentBy: $request->user()?->id,
            forceResend: $forceResend
        );

        $status = $result['status'] ?? 'failed';
        $message = $result['message'] ?? match ($status) {
            'sent' => "Birthday wish sent to {$name}",
            'already_sent' => 'Birthday wish already sent today',
            'skipped' => $result['error'] ?? 'Skipped birthday wish',
            default => $result['error'] ?? 'Failed to send birthday wish',
        };

        $httpOk = in_array($status, ['sent', 'already_sent'], true);

        return response()->json([
            'success' => $httpOk,
            'message' => $message,
            'whatsapp' => $result,
        ], $httpOk ? 200 : 422);
    }

    /**
     * Send automated WhatsApp birthday wishes to all un-wished birthdays today.
     */
    public function sendAllBirthdays(Request $request, AnalyticsController $analyticsController)
    {
        $config = $this->whatsAppService->getConfig();
        if (!$config['whatsapp_enabled']) {
            return response()->json([
                'success' => false,
                'message' => 'WhatsApp integration is disabled in Settings.',
                'sent_count' => 0,
                'skipped_count' => 0,
                'failed_count' => 0,
                'results' => [],
            ], 422);
        }

        $birthdays = $analyticsController->getTodayBirthdaysList();
        $sentCount = 0;
        $skippedCount = 0;
        $failedCount = 0;
        $results = [];

        foreach ($birthdays as $person) {
            if (!empty($person['wished_today'])) {
                $skippedCount++;
                $results[] = [
                    'type' => $person['type'],
                    'id' => $person['id'],
                    'name' => $person['name'],
                    'status' => 'already_sent',
                ];
                continue;
            }

            $res = $this->whatsAppService->sendBirthdayWish(
                type: (string) $person['type'],
                id: (int) $person['id'],
                name: (string) $person['name'],
                phone: $person['phone'] ?? null,
                code: $person['code'] ?? null,
                sentBy: $request->user()?->id,
                forceResend: false
            );

            $st = $res['status'] ?? 'failed';
            if ($st === 'sent') {
                $sentCount++;
            } elseif (in_array($st, ['skipped', 'already_sent'], true)) {
                $skippedCount++;
            } else {
                $failedCount++;
            }

            $results[] = [
                'type' => $person['type'],
                'id' => $person['id'],
                'name' => $person['name'],
                'status' => $st,
                'error' => $res['error'] ?? null,
            ];
        }

        return response()->json([
            'success' => true,
            'message' => "Sent {$sentCount} birthday wish(es) (Skipped: {$skippedCount}, Failed: {$failedCount}).",
            'sent_count' => $sentCount,
            'skipped_count' => $skippedCount,
            'failed_count' => $failedCount,
            'results' => $results,
        ]);
    }
}
