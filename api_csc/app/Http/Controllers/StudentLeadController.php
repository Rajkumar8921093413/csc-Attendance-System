<?php

namespace App\Http\Controllers;

use App\Models\StudentLead;
use App\Models\StudentLeadSibling;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class StudentLeadController extends Controller
{
    /**
     * Display a listing of student leads with filters, search, and summary stats.
     */
    public function index(Request $request)
    {
        // Build shared non-status filtered query so KPI summary cards reflect active Search / School / Class / Column filters
        $baseQuery = StudentLead::query();

        // Search across name, admit card, school, standard, father name, phone numbers, instagram
        if ($request->filled('search')) {
            $searchTerm = trim($request->search);
            $baseQuery->where(function ($q) use ($searchTerm) {
                $q->where('name', 'like', "%{$searchTerm}%")
                  ->orWhere('admit_card_number', 'like', "%{$searchTerm}%")
                  ->orWhere('school_name', 'like', "%{$searchTerm}%")
                  ->orWhere('standard', 'like', "%{$searchTerm}%")
                  ->orWhere('section', 'like', "%{$searchTerm}%")
                  ->orWhere('father_guardian_name', 'like', "%{$searchTerm}%")
                  ->orWhere('father_guardian_mobile', 'like', "%{$searchTerm}%")
                  ->orWhere('student_mobile_number', 'like', "%{$searchTerm}%")
                  ->orWhere('instagram_id', 'like', "%{$searchTerm}%");
            });
        }

        // Filter by school name
        if ($request->filled('school_name')) {
            $baseQuery->where('school_name', $request->school_name);
        }

        // Filter by standard / class
        if ($request->filled('standard')) {
            $baseQuery->where('standard', $request->standard);
        }

        // Filter by gender
        if ($request->filled('gender') && $request->gender !== 'All') {
            $baseQuery->where('gender', $request->gender);
        }

        // Per-column filters
        if ($request->filled('admit_card_number')) {
            $val = trim($request->admit_card_number);
            $baseQuery->where('admit_card_number', 'like', "%{$val}%");
        }

        if ($request->filled('student_query')) {
            $val = trim($request->student_query);
            $baseQuery->where(function ($q) use ($val) {
                $q->where('name', 'like', "%{$val}%")
                  ->orWhere('dob', 'like', "%{$val}%");
            });
        }

        if ($request->filled('school_query')) {
            $val = trim($request->school_query);
            $baseQuery->where(function ($q) use ($val) {
                $q->where('school_name', 'like', "%{$val}%")
                  ->orWhere('section', 'like', "%{$val}%");
            });
        }

        if ($request->filled('section')) {
            $val = trim($request->section);
            $baseQuery->where('section', 'like', "%{$val}%");
        }

        if ($request->filled('parent_query')) {
            $val = trim($request->parent_query);
            $baseQuery->where(function ($q) use ($val) {
                $q->where('father_guardian_name', 'like', "%{$val}%")
                  ->orWhere('father_guardian_mobile', 'like', "%{$val}%");
            });
        }

        if ($request->filled('contact_query')) {
            $val = trim($request->contact_query);
            $baseQuery->where(function ($q) use ($val) {
                $q->where('student_mobile_number', 'like', "%{$val}%")
                  ->orWhere('instagram_id', 'like', "%{$val}%")
                  ->orWhere('pincode', 'like', "%{$val}%")
                  ->orWhere('residential_address', 'like', "%{$val}%");
            });
        }

        if ($request->filled('siblings_filter') && $request->siblings_filter !== 'All') {
            if ($request->siblings_filter === 'has') {
                $baseQuery->has('siblings');
            } elseif ($request->siblings_filter === 'none') {
                $baseQuery->doesntHave('siblings');
            }
        }

        if ($request->filled('sibling_name')) {
            $val = trim($request->sibling_name);
            $baseQuery->whereHas('siblings', function ($q) use ($val) {
                $q->where('sibling_name', 'like', "%{$val}%");
            });
        }

        // Smart Status Breakdown: aggregate all non-status filters so clickable status KPI cards
        // dynamically reflect the filtered School / Class / Search / Column subset without zeroing out sibling stages
        $agg = (clone $baseQuery)->selectRaw("
            COUNT(*) as total,
            SUM(CASE WHEN lead_status = 'New' THEN 1 ELSE 0 END) as new_count,
            SUM(CASE WHEN lead_status = 'Follow_up' THEN 1 ELSE 0 END) as follow_up_count,
            SUM(CASE WHEN lead_status = 'Interested' THEN 1 ELSE 0 END) as interested_count,
            SUM(CASE WHEN lead_status = 'Admitted' THEN 1 ELSE 0 END) as admitted_count,
            SUM(CASE WHEN lead_status = 'Dropped' THEN 1 ELSE 0 END) as dropped_count,
            COUNT(DISTINCT NULLIF(school_name, '')) as schools_count
        ")->first();

        $stats = [
            'total' => (int) ($agg->total ?? 0),
            'new' => (int) ($agg->new_count ?? 0),
            'follow_up' => (int) ($agg->follow_up_count ?? 0),
            'interested' => (int) ($agg->interested_count ?? 0),
            'admitted' => (int) ($agg->admitted_count ?? 0),
            'dropped' => (int) ($agg->dropped_count ?? 0),
            'schools_count' => (int) ($agg->schools_count ?? 0),
        ];

        $query = (clone $baseQuery)->with(['siblings', 'convertedStudent']);

        // Filter by lead status (New, Follow_up, Interested, Admitted, Dropped)
        if ($request->filled('lead_status') && $request->lead_status !== 'All') {
            $query->where('lead_status', $request->lead_status);
        }

        // Sorting
        $sortField = $request->input('sortField', 'id');
        $sortOrder = $request->input('sortOrder', 'desc');
        $allowedSorts = ['id', 'name', 'admit_card_number', 'school_name', 'standard', 'lead_status', 'created_at', 'dob'];
        if (in_array($sortField, $allowedSorts)) {
            $query->orderBy($sortField, $sortOrder === 'asc' ? 'asc' : 'desc');
        } else {
            $query->orderBy('id', 'desc');
        }

        $perPage = min(max((int) $request->input('per_page', 20), 1), 5000);
        $leads = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'stats' => $stats,
            'leads' => $leads,
        ]);
    }

    /**
     * Display the specified student lead.
     */
    public function show(int|string $id)
    {
        $lead = StudentLead::with(['siblings', 'convertedStudent'])->findOrFail($id);

        return response()->json([
            'success' => true,
            'lead' => $lead,
        ]);
    }

    /**
     * Store a newly created student lead in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'dob' => 'nullable|date',
            'gender' => 'nullable|string|in:Male,Female,Other',
            'school_name' => 'nullable|string|max:255',
            'standard' => 'nullable|string|max:100',
            'section' => 'nullable|string|max:50',
            'father_guardian_name' => 'nullable|string|max:255',
            'father_guardian_mobile' => 'nullable|string|max:20',
            'residential_address' => 'nullable|string',
            'pincode' => 'nullable|string|max:10',
            'student_mobile_number' => 'nullable|string|max:20',
            'instagram_id' => 'nullable|string|max:255',
            'lead_status' => 'nullable|string|in:New,Follow_up,Interested,Admitted,Dropped',
            'notes' => 'nullable|string',
            'siblings' => 'nullable', // JSON string or array
        ]);

        $maxAttempts = 5;
        $attempt = 0;

        while ($attempt < $maxAttempts) {
            $attempt++;
            try {
                DB::beginTransaction();

                $normalizedStandard = StudentLead::normalizeStandard($validated['standard'] ?? null);
                $admitCardNumber = StudentLead::generateAdmitCardNumber($normalizedStandard);

                $lead = StudentLead::create([
                    'name' => $validated['name'],
                    'dob' => $validated['dob'] ?? null,
                    'gender' => $validated['gender'] ?? 'Male',
                    'school_name' => $validated['school_name'] ?? null,
                    'standard' => $normalizedStandard,
                    'admit_card_number' => $admitCardNumber,
                    'section' => $validated['section'] ?? null,
                    'father_guardian_name' => $validated['father_guardian_name'] ?? null,
                    'father_guardian_mobile' => $validated['father_guardian_mobile'] ?? null,
                    'residential_address' => $validated['residential_address'] ?? null,
                    'pincode' => $validated['pincode'] ?? null,
                    'student_mobile_number' => $validated['student_mobile_number'] ?? null,
                    'instagram_id' => $validated['instagram_id'] ?? null,
                    'lead_status' => $validated['lead_status'] ?? 'New',
                    'notes' => $validated['notes'] ?? null,
                ]);

                // Siblings handling
                $siblings = $request->input('siblings');
                if (is_string($siblings)) {
                    $siblings = json_decode($siblings, true);
                }

                if (is_array($siblings)) {
                    foreach ($siblings as $sib) {
                        if (!empty($sib['sibling_name'])) {
                            StudentLeadSibling::create([
                                'student_lead_id' => $lead->id,
                                'sibling_name' => $sib['sibling_name'],
                                'age' => !empty($sib['age']) ? (int) $sib['age'] : null,
                                'sex' => $sib['sex'] ?? 'Male',
                                'education_details' => $sib['education_details'] ?? null,
                            ]);
                        }
                    }
                }

                DB::commit();

                return response()->json([
                    'success' => true,
                    'message' => 'Student lead created successfully',
                    'lead' => $lead->load('siblings'),
                ], 201);
            } catch (QueryException $e) {
                DB::rollBack();
                if ($attempt < $maxAttempts && $this->isRetryableConcurrencyException($e)) {
                    usleep(random_int(15000, 45000));
                    continue;
                }
                Log::error('Failed to create student lead: ' . $e->getMessage());
                return response()->json([
                    'success' => false,
                    'message' => 'Failed to create student lead',
                    'error' => $e->getMessage(),
                ], 500);
            } catch (\Exception $e) {
                DB::rollBack();
                Log::error('Failed to create student lead: ' . $e->getMessage());
                return response()->json([
                    'success' => false,
                    'message' => 'Failed to create student lead',
                    'error' => $e->getMessage(),
                ], 500);
            }
        }
    }

    /**
     * Update the specified student lead in storage.
     */
    public function update(Request $request, int|string $id)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'dob' => 'nullable|date',
            'gender' => 'nullable|string|in:Male,Female,Other',
            'school_name' => 'nullable|string|max:255',
            'standard' => 'nullable|string|max:100',
            'section' => 'nullable|string|max:50',
            'father_guardian_name' => 'nullable|string|max:255',
            'father_guardian_mobile' => 'nullable|string|max:20',
            'residential_address' => 'nullable|string',
            'pincode' => 'nullable|string|max:10',
            'student_mobile_number' => 'nullable|string|max:20',
            'instagram_id' => 'nullable|string|max:255',
            'lead_status' => 'nullable|string|in:New,Follow_up,Interested,Admitted,Dropped',
            'notes' => 'nullable|string',
            'siblings' => 'nullable',
        ]);

        try {
            DB::beginTransaction();

            $lead = StudentLead::lockForUpdate()->findOrFail($id);

            $newStandard = StudentLead::normalizeStandard($validated['standard'] ?? null);
            $oldPrefix = StudentLead::extractClassPrefix($lead->standard);
            $newPrefix = StudentLead::extractClassPrefix($newStandard);

            if ($newPrefix !== null) {
                if ($newPrefix === $oldPrefix && !empty($lead->admit_card_number)) {
                    // Same class selected: preserve the existing admit card number
                    $admitCardNumber = $lead->admit_card_number;
                } else {
                    // Class changed or previously missing admit card: generate next sequence for new class
                    $admitCardNumber = StudentLead::generateAdmitCardNumber($newStandard);
                }
            } else {
                $admitCardNumber = null;
            }

            $lead->update([
                'name' => $validated['name'],
                'dob' => $validated['dob'] ?? null,
                'gender' => $validated['gender'] ?? 'Male',
                'school_name' => $validated['school_name'] ?? null,
                'standard' => $newStandard,
                'admit_card_number' => $admitCardNumber,
                'section' => $validated['section'] ?? null,
                'father_guardian_name' => $validated['father_guardian_name'] ?? null,
                'father_guardian_mobile' => $validated['father_guardian_mobile'] ?? null,
                'residential_address' => $validated['residential_address'] ?? null,
                'pincode' => $validated['pincode'] ?? null,
                'student_mobile_number' => $validated['student_mobile_number'] ?? null,
                'instagram_id' => $validated['instagram_id'] ?? null,
                'lead_status' => $validated['lead_status'] ?? $lead->lead_status,
                'notes' => $validated['notes'] ?? $lead->notes,
            ]);

            // Sync siblings
            if ($request->has('siblings')) {
                $siblings = $request->input('siblings');
                if (is_string($siblings)) {
                    $siblings = json_decode($siblings, true);
                }

                if (is_array($siblings)) {
                    // Remove existing siblings and recreate
                    $lead->siblings()->delete();
                    foreach ($siblings as $sib) {
                        if (!empty($sib['sibling_name'])) {
                            StudentLeadSibling::create([
                                'student_lead_id' => $lead->id,
                                'sibling_name' => $sib['sibling_name'],
                                'age' => !empty($sib['age']) ? (int) $sib['age'] : null,
                                'sex' => $sib['sex'] ?? 'Male',
                                'education_details' => $sib['education_details'] ?? null,
                            ]);
                        }
                    }
                }
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Student lead updated successfully',
                'lead' => $lead->fresh('siblings'),
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Failed to update student lead: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to update student lead',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Remove the specified student lead from storage.
     */
    public function destroy(int|string $id)
    {
        try {
            $lead = StudentLead::findOrFail($id);
            $lead->delete();

            return response()->json([
                'success' => true,
                'message' => 'Student lead deleted successfully',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete student lead',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * List distinct schools for filter dropdowns.
     */
    public function schools()
    {
        $schools = StudentLead::whereNotNull('school_name')
            ->where('school_name', '!=', '')
            ->distinct()
            ->orderBy('school_name', 'asc')
            ->pluck('school_name');

        $standards = StudentLead::whereNotNull('standard')
            ->where('standard', '!=', '')
            ->distinct()
            ->orderBy('standard', 'asc')
            ->pluck('standard');

        return response()->json([
            'success' => true,
            'schools' => $schools,
            'standards' => $standards,
            'standard_options' => array_values(StudentLead::STANDARD_MAP),
        ]);
    }

    /**
     * Bulk Import Leads from CSV / Excel file.
     */
    public function importCsv(Request $request)
    {
        $request->validate([
            'file' => 'required|file|mimes:csv,txt',
        ]);

        $file = $request->file('file');
        $path = $file->getRealPath();

        $handle = fopen($path, 'r');
        if ($handle === false) {
            return response()->json([
                'success' => false,
                'message' => 'Unable to read the uploaded CSV file.',
            ], 422);
        }

        // Detect delimiter (comma, semicolon, or tab) from the first non-empty line
        $firstLine = '';
        while (($line = fgets($handle)) !== false) {
            $stripped = preg_replace('/^\xEF\xBB\xBF/', '', $line);
            if (trim($stripped) !== '') {
                $firstLine = $stripped;
                break;
            }
        }

        $delimiter = ',';
        if ($firstLine !== '') {
            $counts = [
                ',' => substr_count($firstLine, ','),
                ';' => substr_count($firstLine, ';'),
                "\t" => substr_count($firstLine, "\t"),
            ];
            arsort($counts);
            $topDelimiter = array_key_first($counts);
            if ($topDelimiter !== null && $counts[$topDelimiter] > 0) {
                $delimiter = $topDelimiter;
            }
        }

        rewind($handle);
        $rows = [];
        while (($row = fgetcsv($handle, 0, $delimiter)) !== false) {
            $rows[] = $row;
        }
        fclose($handle);

        // Remove leading blank lines before header
        while (!empty($rows) && (empty($rows[0]) || (count($rows[0]) === 1 && trim((string) ($rows[0][0] ?? '')) === ''))) {
            array_shift($rows);
        }

        if (count($rows) < 2) {
            return response()->json([
                'success' => false,
                'message' => 'The uploaded file is empty or missing data rows.',
            ], 422);
        }

        // Header mapping (strip UTF-8 BOM, collapse multiple underscores)
        $rawHeaders = array_shift($rows);
        $headerMap = [];

        foreach ($rawHeaders as $index => $header) {
            $noBom = preg_replace('/^\xEF\xBB\xBF/', '', (string) $header);
            $replaced = str_replace([' ', '-', '/', '.'], '_', $noBom);
            $asciiOnly = preg_replace('/[^a-zA-Z0-9_]/', '', $replaced);
            $cleanHeader = trim(strtolower(preg_replace('/_+/', '_', $asciiOnly)), '_');
            $headerMap[$index] = $cleanHeader;
        }

        $imported = 0;
        $skipped = 0;
        $admitCardsGenerated = 0;
        $unmatchedStandardCount = 0;

        DB::beginTransaction();
        try {
            foreach ($rows as $row) {
                if (empty($row) || (count($row) === 1 && trim((string) ($row[0] ?? '')) === '')) {
                    continue;
                }

                $data = [];
                foreach ($row as $colIdx => $val) {
                    $key = $headerMap[$colIdx] ?? null;
                    if ($key) {
                        $cleanVal = str_replace("\xC2\xA0", ' ', (string) $val);
                        $data[$key] = trim($cleanVal);
                    }
                }

                // Extract fields by flexible matching
                $name = $data['name'] ?? $data['student_name'] ?? $data['student'] ?? null;
                if (empty($name)) {
                    $skipped++;
                    continue;
                }

                $dob = $data['dob'] ?? $data['date_of_birth'] ?? null;
                if (!empty($dob)) {
                    $timestamp = strtotime($dob);
                    $dob = $timestamp ? date('Y-m-d', $timestamp) : null;
                }

                $gender = $data['gender'] ?? $data['sex'] ?? 'Male';
                $gender = ucfirst(strtolower($gender));
                if (!in_array($gender, ['Male', 'Female', 'Other'])) {
                    $gender = 'Male';
                }

                $schoolName = $data['school_name'] ?? $data['school'] ?? null;
                $rawStandard = $data['standard']
                    ?? $data['standard_class']
                    ?? $data['class_standard']
                    ?? $data['class']
                    ?? $data['std']
                    ?? $data['class_code']
                    ?? $data['stream']
                    ?? $data['group']
                    ?? null;
                $standard = StudentLead::normalizeStandard($rawStandard);
                $admitCardNumber = StudentLead::generateAdmitCardNumber($standard);

                if ($admitCardNumber !== null) {
                    $admitCardsGenerated++;
                } else {
                    $unmatchedStandardCount++;
                }

                $section = $data['section'] ?? $data['sec'] ?? null;
                $fatherName = $data['father_guardian_name'] ?? $data['father_name'] ?? $data['guardian_name'] ?? null;
                $fatherMobile = $data['father_guardian_mobile'] ?? $data['father_mobile'] ?? $data['guardian_mobile'] ?? null;
                $address = $data['residential_address'] ?? $data['address'] ?? null;
                $pincode = $data['pincode'] ?? $data['pin_code'] ?? $data['pin'] ?? null;
                $studentMobile = $data['student_mobile_number'] ?? $data['student_mobile'] ?? $data['mobile'] ?? null;
                $instagram = $data['instagram_id'] ?? $data['instagram'] ?? $data['insta_id'] ?? null;
                $notes = $data['notes'] ?? null;

                StudentLead::create([
                    'name' => $name,
                    'dob' => $dob,
                    'gender' => $gender,
                    'school_name' => $schoolName,
                    'standard' => $standard,
                    'admit_card_number' => $admitCardNumber,
                    'section' => $section,
                    'father_guardian_name' => $fatherName,
                    'father_guardian_mobile' => $fatherMobile,
                    'residential_address' => $address,
                    'pincode' => $pincode,
                    'student_mobile_number' => $studentMobile,
                    'instagram_id' => $instagram,
                    'notes' => $notes,
                    'lead_status' => 'New',
                ]);

                $imported++;
            }

            DB::commit();

            $details = ["{$admitCardsGenerated} admit card(s) generated"];
            if ($unmatchedStandardCount > 0) {
                $details[] = "{$unmatchedStandardCount} without matching class code";
            }
            if ($skipped > 0) {
                $details[] = "{$skipped} empty/invalid rows skipped";
            }

            return response()->json([
                'success' => true,
                'message' => "Successfully imported {$imported} leads (" . implode(', ', $details) . ").",
                'imported_count' => $imported,
                'skipped_count' => $skipped,
                'admit_cards_generated' => $admitCardsGenerated,
                'unmatched_standard_count' => $unmatchedStandardCount,
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('CSV import failed: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to import CSV data',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Detect transient unique-key collision or deadlock during concurrent admit card generation.
     */
    private function isRetryableConcurrencyException(QueryException $e): bool
    {
        $sqlState = (string) ($e->errorInfo[0] ?? $e->getCode());
        $driverCode = (int) ($e->errorInfo[1] ?? 0);

        return in_array($sqlState, ['23000', '40001'], true)
            || in_array($driverCode, [1062, 1213, 1205], true);
    }
}
