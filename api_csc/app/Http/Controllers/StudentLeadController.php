<?php

namespace App\Http\Controllers;

use App\Models\StudentLead;
use App\Models\StudentLeadSibling;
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
        $query = StudentLead::with(['siblings', 'convertedStudent']);

        // Search across name, school, standard, father name, phone numbers, instagram
        if ($request->filled('search')) {
            $searchTerm = trim($request->search);
            $query->where(function ($q) use ($searchTerm) {
                $q->where('name', 'like', "%{$searchTerm}%")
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
            $query->where('school_name', $request->school_name);
        }

        // Filter by standard / class
        if ($request->filled('standard')) {
            $query->where('standard', $request->standard);
        }

        // Filter by lead status (New, Follow_up, Interested, Admitted, Dropped)
        if ($request->filled('lead_status') && $request->lead_status !== 'All') {
            $query->where('lead_status', $request->lead_status);
        }

        // Filter by gender
        if ($request->filled('gender') && $request->gender !== 'All') {
            $query->where('gender', $request->gender);
        }

        // Sorting
        $sortField = $request->input('sortField', 'id');
        $sortOrder = $request->input('sortOrder', 'desc');
        $allowedSorts = ['id', 'name', 'school_name', 'standard', 'lead_status', 'created_at', 'dob'];
        if (in_array($sortField, $allowedSorts)) {
            $query->orderBy($sortField, $sortOrder === 'asc' ? 'asc' : 'desc');
        } else {
            $query->orderBy('id', 'desc');
        }

        // Summary Counts (for header stat cards)
        $stats = [
            'total' => StudentLead::count(),
            'new' => StudentLead::where('lead_status', 'New')->count(),
            'follow_up' => StudentLead::where('lead_status', 'Follow_up')->count(),
            'interested' => StudentLead::where('lead_status', 'Interested')->count(),
            'admitted' => StudentLead::where('lead_status', 'Admitted')->count(),
            'dropped' => StudentLead::where('lead_status', 'Dropped')->count(),
            'schools_count' => StudentLead::whereNotNull('school_name')->distinct('school_name')->count('school_name'),
        ];

        $perPage = (int) $request->input('per_page', 20);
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
    public function show($id)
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
            'standard' => 'nullable|string|max:50',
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

        try {
            DB::beginTransaction();

            $lead = StudentLead::create([
                'name' => $validated['name'],
                'dob' => $validated['dob'] ?? null,
                'gender' => $validated['gender'] ?? 'Male',
                'school_name' => $validated['school_name'] ?? null,
                'standard' => $validated['standard'] ?? null,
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

    /**
     * Update the specified student lead in storage.
     */
    public function update(Request $request, $id)
    {
        $lead = StudentLead::findOrFail($id);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'dob' => 'nullable|date',
            'gender' => 'nullable|string|in:Male,Female,Other',
            'school_name' => 'nullable|string|max:255',
            'standard' => 'nullable|string|max:50',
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

            $lead->update([
                'name' => $validated['name'],
                'dob' => $validated['dob'] ?? null,
                'gender' => $validated['gender'] ?? 'Male',
                'school_name' => $validated['school_name'] ?? null,
                'standard' => $validated['standard'] ?? null,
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
    public function destroy($id)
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

        $rows = array_map('str_getcsv', file($path));
        if (count($rows) < 2) {
            return response()->json([
                'success' => false,
                'message' => 'The uploaded file is empty or missing data rows.',
            ], 422);
        }

        // Header mapping
        $rawHeaders = array_shift($rows);
        $headerMap = [];

        foreach ($rawHeaders as $index => $header) {
            $cleanHeader = strtolower(trim(preg_replace('/[^a-zA-Z0-9_]/', '', str_replace([' ', '-', '/'], '_', $header))));
            $headerMap[$index] = $cleanHeader;
        }

        $imported = 0;
        $skipped = 0;

        DB::beginTransaction();
        try {
            foreach ($rows as $row) {
                if (empty($row) || (count($row) === 1 && empty($row[0]))) {
                    continue;
                }

                $data = [];
                foreach ($row as $colIdx => $val) {
                    $key = $headerMap[$colIdx] ?? null;
                    if ($key) {
                        $data[$key] = trim($val);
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
                $standard = $data['standard'] ?? $data['class'] ?? $data['std'] ?? null;
                $section = $data['section'] ?? $data['sec'] ?? null;
                $fatherName = $data['father_guardian_name'] ?? $data['father_name'] ?? $data['guardian_name'] ?? null;
                $fatherMobile = $data['father_guardian_mobile'] ?? $data['father_mobile'] ?? $data['guardian_mobile'] ?? null;
                $address = $data['residential_address'] ?? $data['address'] ?? null;
                $pincode = $data['pincode'] ?? $data['pin_code'] ?? $data['pin'] ?? null;
                $studentMobile = $data['student_mobile_number'] ?? $data['student_mobile'] ?? $data['mobile'] ?? null;
                $instagram = $data['instagram_id'] ?? $data['instagram'] ?? $data['insta_id'] ?? null;

                StudentLead::create([
                    'name' => $name,
                    'dob' => $dob,
                    'gender' => $gender,
                    'school_name' => $schoolName,
                    'standard' => $standard,
                    'section' => $section,
                    'father_guardian_name' => $fatherName,
                    'father_guardian_mobile' => $fatherMobile,
                    'residential_address' => $address,
                    'pincode' => $pincode,
                    'student_mobile_number' => $studentMobile,
                    'instagram_id' => $instagram,
                    'lead_status' => 'New',
                ]);

                $imported++;
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => "Successfully imported {$imported} leads (" . ($skipped > 0 ? "{$skipped} skipped" : "all valid") . ").",
                'imported_count' => $imported,
                'skipped_count' => $skipped,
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
}
