<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use App\Models\WhatsAppLog;
use App\Services\WhatsAppService;
use Illuminate\Http\Request;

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
}
