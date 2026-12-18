<?php

namespace App\Http\Controllers;

use App\Models\DirectEnquiry;
use App\Services\WhatsAppService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class DirectEnquiryController extends Controller
{
    /**
     * List direct enquiries with global search, per-column filters, sorting, and stats.
     */
    public function index(Request $request)
    {
        $query = DirectEnquiry::with(['convertedStudent', 'interestedPackage', 'latestWhatsappLog']);

        // Global search
        if ($request->filled('search')) {
            $term = trim((string) $request->search);
            $query->where(function ($q) use ($term) {
                $q->where('name', 'like', "%{$term}%")
                    ->orWhere('enquiry_code', 'like', "%{$term}%")
                    ->orWhere('mobile', 'like', "%{$term}%")
                    ->orWhere('alternate_mobile', 'like', "%{$term}%")
                    ->orWhere('email', 'like', "%{$term}%")
                    ->orWhere('interested_course', 'like', "%{$term}%")
                    ->orWhere('area_city', 'like', "%{$term}%")
                    ->orWhere('father_guardian_name', 'like', "%{$term}%")
                    ->orWhere('notes', 'like', "%{$term}%");
            });
        }

        // Per-column filters
        if ($request->filled('enquiry_code')) {
            $query->where('enquiry_code', 'like', '%' . trim((string) $request->enquiry_code) . '%');
        }
        if ($request->filled('name')) {
            $query->where('name', 'like', '%' . trim((string) $request->name) . '%');
        }
        if ($request->filled('mobile')) {
            $mob = trim((string) $request->mobile);
            $query->where(function ($q) use ($mob) {
                $q->where('mobile', 'like', "%{$mob}%")
                    ->orWhere('alternate_mobile', 'like', "%{$mob}%")
                    ->orWhere('father_guardian_mobile', 'like', "%{$mob}%");
            });
        }
        if ($request->filled('category') && $request->category !== 'All') {
            $query->where('category', $request->category);
        }
        if ($request->filled('interested_course') && $request->interested_course !== 'All') {
            $query->where('interested_course', 'like', '%' . trim((string) $request->interested_course) . '%');
        }
        if ($request->filled('enquiry_source') && $request->enquiry_source !== 'All') {
            $query->where('enquiry_source', $request->enquiry_source);
        }
        if ($request->filled('lead_status') && $request->lead_status !== 'All') {
            $query->where('lead_status', $request->lead_status);
        }
        if ($request->filled('area_city')) {
            $query->where('area_city', 'like', '%' . trim((string) $request->area_city) . '%');
        }
        if ($request->filled('handled_by')) {
            $query->where('handled_by', 'like', '%' . trim((string) $request->handled_by) . '%');
        }
        if ($request->filled('enquiry_date_from')) {
            $query->whereDate('enquiry_date', '>=', $request->enquiry_date_from);
        }
        if ($request->filled('enquiry_date_to')) {
            $query->whereDate('enquiry_date', '<=', $request->enquiry_date_to);
        }
        if ($request->filled('follow_up_filter') && $request->follow_up_filter !== 'All') {
            $today = Carbon::today()->toDateString();
            if ($request->follow_up_filter === 'today') {
                $query->whereDate('next_follow_up_date', $today)
                    ->whereNotIn('lead_status', ['Admitted', 'Dropped']);
            } elseif ($request->follow_up_filter === 'overdue') {
                $query->whereNotNull('next_follow_up_date')
                    ->whereDate('next_follow_up_date', '<', $today)
                    ->whereNotIn('lead_status', ['Admitted', 'Dropped']);
            } elseif ($request->follow_up_filter === 'upcoming') {
                $query->whereDate('next_follow_up_date', '>', $today)
                    ->whereNotIn('lead_status', ['Admitted', 'Dropped']);
            }
        }

        // Safe sorting
        $sortField = (string) $request->input('sortField', 'id');
        $sortOrder = strtolower((string) $request->input('sortOrder', 'desc')) === 'asc' ? 'asc' : 'desc';
        $allowedSorts = [
            'id', 'enquiry_code', 'enquiry_date', 'name', 'mobile', 'category',
            'interested_course', 'enquiry_source', 'lead_status',
            'next_follow_up_date', 'area_city', 'handled_by', 'created_at'
        ];
        if (in_array($sortField, $allowedSorts, true)) {
            $query->orderBy($sortField, $sortOrder);
        } else {
            $query->orderBy('id', 'desc');
        }

        // Single aggregate stats query
        $todayStr = Carbon::today()->toDateString();
        $agg = DirectEnquiry::selectRaw("
            COUNT(*) as total,
            SUM(CASE WHEN lead_status = 'New' THEN 1 ELSE 0 END) as new_count,
            SUM(CASE WHEN lead_status = 'Follow_up' THEN 1 ELSE 0 END) as follow_up_count,
            SUM(CASE WHEN lead_status = 'Interested' THEN 1 ELSE 0 END) as interested_count,
            SUM(CASE WHEN lead_status = 'Admitted' THEN 1 ELSE 0 END) as admitted_count,
            SUM(CASE WHEN lead_status = 'Dropped' THEN 1 ELSE 0 END) as dropped_count,
            SUM(CASE WHEN next_follow_up_date = ? AND lead_status NOT IN ('Admitted', 'Dropped') THEN 1 ELSE 0 END) as today_followups
        ", [$todayStr])->first();

        $stats = [
            'total' => (int) ($agg->total ?? 0),
            'new' => (int) ($agg->new_count ?? 0),
            'follow_up' => (int) ($agg->follow_up_count ?? 0),
            'interested' => (int) ($agg->interested_count ?? 0),
            'admitted' => (int) ($agg->admitted_count ?? 0),
            'dropped' => (int) ($agg->dropped_count ?? 0),
            'today_followups' => (int) ($agg->today_followups ?? 0),
        ];

        $perPage = min(max((int) $request->input('per_page', 25), 1), 5000);
        $enquiries = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'stats' => $stats,
            'enquiries' => $enquiries,
        ]);
    }

    /**
     * Distinct metadata values for filter dropdowns.
     */
    public function meta()
    {
        $interestedCourses = DirectEnquiry::whereNotNull('interested_course')
            ->where('interested_course', '!=', '')
            ->distinct()
            ->orderBy('interested_course')
            ->pluck('interested_course');

        $enquirySources = DirectEnquiry::whereNotNull('enquiry_source')
            ->where('enquiry_source', '!=', '')
            ->distinct()
            ->orderBy('enquiry_source')
            ->pluck('enquiry_source');

        $areas = DirectEnquiry::whereNotNull('area_city')
            ->where('area_city', '!=', '')
            ->distinct()
            ->orderBy('area_city')
            ->pluck('area_city');

        $handlers = DirectEnquiry::whereNotNull('handled_by')
            ->where('handled_by', '!=', '')
            ->distinct()
            ->orderBy('handled_by')
            ->pluck('handled_by');

        $categories = DirectEnquiry::whereNotNull('category')
            ->where('category', '!=', '')
            ->distinct()
            ->orderBy('category')
            ->pluck('category');

        return response()->json([
            'success' => true,
            'interested_courses' => $interestedCourses,
            'enquiry_sources' => $enquirySources,
            'areas' => $areas,
            'handlers' => $handlers,
            'categories' => $categories,
        ]);
    }

    /**
     * Store a newly created direct enquiry.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'enquiry_date' => 'nullable|date',
            'name' => 'required|string|max:255',
            'dob' => 'nullable|date',
            'gender' => 'nullable|string|in:Male,Female,Other',
            'mobile' => 'required|string|max:20',
            'alternate_mobile' => 'nullable|string|max:20',
            'email' => 'nullable|email|max:255',
            'father_guardian_name' => 'nullable|string|max:255',
            'father_guardian_mobile' => 'nullable|string|max:20',
            'address' => 'nullable|string',
            'pincode' => 'nullable|string|max:15',
            'area_city' => 'nullable|string|max:255',
            'category' => 'nullable|string|max:100',
            'qualification_institution' => 'nullable|string|max:255',
            'standard_course' => 'nullable|string|max:255',
            'interested_course' => 'nullable|string|max:255',
            'interested_package_id' => 'nullable|integer|exists:packages,id',
            'preferred_timing' => 'nullable|string|max:100',
            'enquiry_source' => 'nullable|string|max:100',
            'referred_by' => 'nullable|string|max:255',
            'handled_by' => 'nullable|string|max:255',
            'lead_status' => 'nullable|string|in:New,Follow_up,Interested,Admitted,Dropped',
            'next_follow_up_date' => 'nullable|date',
            'notes' => 'nullable|string',
            'send_whatsapp' => 'nullable|boolean',
            'send_whatsapp_parent' => 'nullable|boolean',
        ]);

        try {
            DB::beginTransaction();

            $enquiry = DirectEnquiry::create([
                'enquiry_code' => DirectEnquiry::generateEnquiryCode(),
                'enquiry_date' => $validated['enquiry_date'] ?? Carbon::today()->toDateString(),
                'name' => trim($validated['name']),
                'dob' => $validated['dob'] ?? null,
                'gender' => $validated['gender'] ?? 'Male',
                'mobile' => trim($validated['mobile']),
                'alternate_mobile' => $validated['alternate_mobile'] ?? null,
                'email' => $validated['email'] ?? null,
                'father_guardian_name' => $validated['father_guardian_name'] ?? null,
                'father_guardian_mobile' => $validated['father_guardian_mobile'] ?? null,
                'address' => $validated['address'] ?? null,
                'pincode' => $validated['pincode'] ?? null,
                'area_city' => $validated['area_city'] ?? null,
                'category' => $validated['category'] ?? 'School',
                'qualification_institution' => $validated['qualification_institution'] ?? null,
                'standard_course' => $validated['standard_course'] ?? null,
                'interested_course' => $validated['interested_course'] ?? null,
                'interested_package_id' => $validated['interested_package_id'] ?? null,
                'preferred_timing' => $validated['preferred_timing'] ?? null,
                'enquiry_source' => $validated['enquiry_source'] ?? 'Walk-in',
                'referred_by' => $validated['referred_by'] ?? null,
                'handled_by' => $validated['handled_by'] ?? null,
                'lead_status' => $validated['lead_status'] ?? 'New',
                'next_follow_up_date' => $validated['next_follow_up_date'] ?? null,
                'notes' => $validated['notes'] ?? null,
            ]);

            DB::commit();

            // Trigger WhatsApp strictly AFTER DB::commit() so enquiry creation never fails if WhatsApp fails
            $whatsappResult = [
                'success' => true,
                'status' => 'skipped',
                'phone' => $enquiry->mobile,
                'message_id' => null,
                'error' => null,
            ];

            try {
                $whatsAppService = app(WhatsAppService::class);
                $waConfig = $whatsAppService->getConfig();
                $shouldSend = $request->has('send_whatsapp')
                    ? $request->boolean('send_whatsapp')
                    : (bool) $waConfig['whatsapp_auto_direct_enquiry'];

                if (!$waConfig['whatsapp_enabled']) {
                    $whatsappResult = $whatsAppService->logSkippedDirectEnquiry(
                        $enquiry,
                        'Global WhatsApp integration disabled in Settings',
                        $request->user()?->id
                    );
                } elseif (!$shouldSend) {
                    $whatsappResult = $whatsAppService->logSkippedDirectEnquiry(
                        $enquiry,
                        'Disabled by per-entry toggle or auto-send setting',
                        $request->user()?->id
                    );
                } else {
                    $whatsappResult = $whatsAppService->sendDirectEnquiryWelcome(
                        $enquiry,
                        $request->user()?->id,
                        $request->boolean('send_whatsapp_parent', false)
                    );
                }
            } catch (\Throwable $waEx) {
                Log::warning('Post-commit DirectEnquiry WhatsApp failed: ' . $waEx->getMessage());
                $whatsappResult = [
                    'success' => false,
                    'status' => 'failed',
                    'phone' => $enquiry->mobile,
                    'message_id' => null,
                    'error' => $waEx->getMessage(),
                ];
            }

            return response()->json([
                'success' => true,
                'message' => 'Direct enquiry created successfully',
                'enquiry' => $enquiry->load(['convertedStudent', 'interestedPackage', 'latestWhatsappLog']),
                'whatsapp' => $whatsappResult,
            ], 201);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Failed to create direct enquiry: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to create direct enquiry',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Show single direct enquiry.
     */
    public function show(int|string $id)
    {
        $enquiry = DirectEnquiry::with(['convertedStudent', 'interestedPackage', 'latestWhatsappLog'])->findOrFail($id);

        return response()->json([
            'success' => true,
            'enquiry' => $enquiry,
        ]);
    }

    /**
     * Update an existing direct enquiry.
     */
    public function update(Request $request, int|string $id)
    {
        $enquiry = DirectEnquiry::findOrFail($id);

        $validated = $request->validate([
            'enquiry_date' => 'nullable|date',
            'name' => 'sometimes|required|string|max:255',
            'dob' => 'nullable|date',
            'gender' => 'nullable|string|in:Male,Female,Other',
            'mobile' => 'sometimes|required|string|max:20',
            'alternate_mobile' => 'nullable|string|max:20',
            'email' => 'nullable|email|max:255',
            'father_guardian_name' => 'nullable|string|max:255',
            'father_guardian_mobile' => 'nullable|string|max:20',
            'address' => 'nullable|string',
            'pincode' => 'nullable|string|max:15',
            'area_city' => 'nullable|string|max:255',
            'category' => 'nullable|string|max:100',
            'qualification_institution' => 'nullable|string|max:255',
            'standard_course' => 'nullable|string|max:255',
            'interested_course' => 'nullable|string|max:255',
            'interested_package_id' => 'nullable|integer|exists:packages,id',
            'preferred_timing' => 'nullable|string|max:100',
            'enquiry_source' => 'nullable|string|max:100',
            'referred_by' => 'nullable|string|max:255',
            'handled_by' => 'nullable|string|max:255',
            'lead_status' => 'nullable|string|in:New,Follow_up,Interested,Admitted,Dropped',
            'next_follow_up_date' => 'nullable|date',
            'notes' => 'nullable|string',
            'send_whatsapp' => 'nullable|boolean',
            'send_whatsapp_parent' => 'nullable|boolean',
        ]);

        try {
            $enquiry->update($validated);

            return response()->json([
                'success' => true,
                'message' => 'Direct enquiry updated successfully',
                'enquiry' => $enquiry->fresh(['convertedStudent', 'interestedPackage', 'latestWhatsappLog']),
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to update direct enquiry: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to update direct enquiry',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Delete a direct enquiry.
     */
    public function destroy(int|string $id)
    {
        try {
            $enquiry = DirectEnquiry::findOrFail($id);
            $enquiry->delete();

            return response()->json([
                'success' => true,
                'message' => 'Direct enquiry deleted successfully',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete direct enquiry',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Manually send or resend welcome WhatsApp message for an existing direct enquiry.
     */
    public function sendWhatsApp(int|string $id, Request $request, WhatsAppService $whatsAppService)
    {
        $enquiry = DirectEnquiry::findOrFail($id);
        $config = $whatsAppService->getConfig();

        if (!$config['whatsapp_enabled']) {
            return response()->json([
                'success' => false,
                'message' => 'WhatsApp integration is currently disabled in Settings.',
                'whatsapp' => [
                    'status' => 'skipped',
                    'phone' => $enquiry->mobile,
                    'error' => 'Global WhatsApp integration is disabled in Settings.',
                ],
            ], 422);
        }

        $result = $whatsAppService->sendDirectEnquiryWelcome(
            $enquiry,
            $request->user()?->id,
            $request->boolean('send_whatsapp_parent', false)
        );

        return response()->json([
            'success' => $result['success'],
            'message' => $result['success']
                ? 'WhatsApp welcome message sent to ' . $result['phone']
                : ('Failed to send WhatsApp message: ' . ($result['error'] ?? 'Unknown error')),
            'whatsapp' => $result,
        ], $result['success'] ? 200 : 422);
    }

    /**
     * Bulk import direct enquiries from parsed JSON rows (Excel/CSV) or uploaded CSV file.
     */
    public function importBulk(Request $request)
    {
        $rowsToImport = [];

        if ($request->hasFile('file')) {
            $request->validate([
                'file' => 'required|file|mimes:csv,txt',
            ]);

            $handle = fopen($request->file('file')->getRealPath(), 'r');
            if ($handle === false) {
                return response()->json([
                    'success' => false,
                    'message' => 'Could not open uploaded CSV file.',
                ], 400);
            }

            $headers = fgetcsv($handle);
            if ($headers) {
                $cleanHeaders = array_map(function ($h) {
                    $h = preg_replace('/^\xEF\xBB\xBF/', '', (string) $h);
                    return strtolower(trim(preg_replace('/[^a-zA-Z0-9]+/', '_', $h), '_'));
                }, $headers);

                while (($row = fgetcsv($handle)) !== false) {
                    if (count(array_filter($row, fn($v) => trim((string) $v) !== '')) === 0) {
                        continue;
                    }
                    $assoc = [];
                    foreach ($cleanHeaders as $idx => $key) {
                        $assoc[$key] = isset($row[$idx]) ? trim((string) $row[$idx]) : null;
                    }
                    $rowsToImport[] = $assoc;
                }
            }
            fclose($handle);
        } elseif ($request->has('rows')) {
            $request->validate([
                'rows' => 'required|array|min:1',
            ]);
            $rawRows = $request->input('rows', []);
            foreach ($rawRows as $raw) {
                if (!is_array($raw)) {
                    continue;
                }
                $normalized = [];
                foreach ($raw as $k => $v) {
                    $cleanKey = strtolower(trim(preg_replace('/[^a-zA-Z0-9]+/', '_', (string) $k), '_'));
                    $normalized[$cleanKey] = is_scalar($v) ? trim((string) $v) : null;
                }
                $rowsToImport[] = $normalized;
            }
        } else {
            return response()->json([
                'success' => false,
                'message' => 'Please provide either a CSV file or parsed Excel/CSV rows.',
            ], 422);
        }

        if (count($rowsToImport) === 0) {
            return response()->json([
                'success' => false,
                'message' => 'No valid data rows found in the uploaded file.',
            ], 422);
        }

        $importedCount = 0;
        $skippedCount = 0;
        $errors = [];

        $allowedStatuses = ['New', 'Follow_up', 'Interested', 'Admitted', 'Dropped'];

        try {
            DB::beginTransaction();

            foreach ($rowsToImport as $idx => $r) {
                $rowNum = $idx + 2; // 1-based + header row

                $name = $this->pick($r, ['name', 'student_name', 'full_name', 'visitor_name']);
                $mobile = $this->pick($r, ['mobile', 'phone', 'phone_number', 'contact', 'mobile_number', 'contact_number']);

                if (empty($name) || empty($mobile)) {
                    $skippedCount++;
                    $errors[] = "Row {$rowNum}: Missing required Name or Mobile.";
                    continue;
                }

                $statusRaw = $this->pick($r, ['lead_status', 'status']);
                $status = 'New';
                if (!empty($statusRaw)) {
                    $normStatus = str_replace([' ', '-'], '_', trim($statusRaw));
                    foreach ($allowedStatuses as $allowed) {
                        if (strcasecmp($normStatus, $allowed) === 0) {
                            $status = $allowed;
                            break;
                        }
                    }
                }

                $genderRaw = $this->pick($r, ['gender', 'sex']);
                $gender = 'Male';
                if (!empty($genderRaw)) {
                    if (stripos($genderRaw, 'f') === 0) {
                        $gender = 'Female';
                    } elseif (stripos($genderRaw, 'o') === 0) {
                        $gender = 'Other';
                    }
                }

                $enquiryDate = $this->parseFlexibleDate($this->pick($r, ['enquiry_date', 'date'])) ?? Carbon::today()->toDateString();
                $dob = $this->parseFlexibleDate($this->pick($r, ['dob', 'date_of_birth']));
                $nextFollowUp = $this->parseFlexibleDate($this->pick($r, ['next_follow_up_date', 'follow_up_date', 'followup_date']));

                $email = $this->pick($r, ['email', 'email_id', 'email_address']);
                if (!empty($email) && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                    $email = null;
                }

                DirectEnquiry::create([
                    'enquiry_code' => DirectEnquiry::generateEnquiryCode(),
                    'enquiry_date' => $enquiryDate,
                    'name' => $name,
                    'dob' => $dob,
                    'gender' => $gender,
                    'mobile' => $mobile,
                    'alternate_mobile' => $this->pick($r, ['alternate_mobile', 'alt_mobile', 'alternate_phone']),
                    'email' => $email,
                    'father_guardian_name' => $this->pick($r, ['father_guardian_name', 'father_name', 'guardian_name', 'parent_name']),
                    'father_guardian_mobile' => $this->pick($r, ['father_guardian_mobile', 'father_mobile', 'guardian_mobile', 'parent_mobile']),
                    'address' => $this->pick($r, ['address', 'residential_address']),
                    'pincode' => $this->pick($r, ['pincode', 'pin_code', 'zip']),
                    'area_city' => $this->pick($r, ['area_city', 'area', 'city', 'location']),
                    'category' => $this->pick($r, ['category', 'type']) ?: 'School',
                    'qualification_institution' => $this->pick($r, ['qualification_institution', 'school_college_company', 'school_name', 'college_name', 'institution', 'qualification']),
                    'standard_course' => $this->pick($r, ['standard_course', 'standard', 'class', 'degree', 'role']),
                    'interested_course' => $this->pick($r, ['interested_course', 'course', 'interested_in', 'package']),
                    'preferred_timing' => $this->pick($r, ['preferred_timing', 'timing', 'batch_timing']),
                    'enquiry_source' => $this->pick($r, ['enquiry_source', 'source']) ?: 'Walk-in',
                    'referred_by' => $this->pick($r, ['referred_by', 'reference']),
                    'handled_by' => $this->pick($r, ['handled_by', 'counselor', 'staff']),
                    'lead_status' => $status,
                    'next_follow_up_date' => $nextFollowUp,
                    'notes' => $this->pick($r, ['notes', 'remarks', 'comment']),
                ]);

                $importedCount++;
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => "Imported {$importedCount} direct enquiries successfully" . ($skippedCount > 0 ? " ({$skippedCount} skipped)." : '.'),
                'imported_count' => $importedCount,
                'skipped_count' => $skippedCount,
                'errors' => array_slice($errors, 0, 50),
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Bulk import direct enquiries failed: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to bulk import direct enquiries',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    private function pick(array $row, array $keys): ?string
    {
        foreach ($keys as $k) {
            if (isset($row[$k]) && trim((string) $row[$k]) !== '') {
                return trim((string) $row[$k]);
            }
        }
        return null;
    }

    private function parseFlexibleDate(?string $val): ?string
    {
        if (empty($val)) {
            return null;
        }
        $val = trim($val);

        // Handle Excel serial date numbers (days since 1899-12-30)
        if (is_numeric($val) && (float) $val > 1000 && (float) $val < 100000) {
            try {
                return Carbon::create(1899, 12, 30, 0, 0, 0)->addDays((int) floor((float) $val))->toDateString();
            } catch (\Exception $e) {
                // fallback below
            }
        }

        $formats = ['Y-m-d', 'd-m-Y', 'd/m/Y', 'Y/m/d', 'm/d/Y', 'd M Y', 'd-M-Y'];
        foreach ($formats as $fmt) {
            try {
                $dt = Carbon::createFromFormat($fmt, $val);
                if ($dt !== false) {
                    return $dt->toDateString();
                }
            } catch (\Exception $e) {
                continue;
            }
        }

        try {
            return Carbon::parse($val)->toDateString();
        } catch (\Exception $e) {
            return null;
        }
    }
}
