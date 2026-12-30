<?php

namespace App\Http\Controllers;

use App\Models\Student;
use App\Models\StudentSibling;
use App\Models\StudentDocument;
use App\Services\WhatsAppService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class StudentController extends Controller
{
    /**
     * Display a listing of students along with their selected packages.
     */
    public function index(Request $request)
    {
        $query = Student::with(['package', 'batches', 'offer', 'documents', 'siblings', 'fees', 'bookIssues.item']);

        // Dynamic Filtering from AG Grid
        $allowedFilters = [
            'first_name', 'last_name', 'student_code', 'mobile', 'email', 'gender', 'religion', 'community', 
            'aadhar_card_no', 'status', 'category', 'school_college_name', 
            'standard', 'enrollment_no', 'common_ent_no', 'father_name', 
            'father_mobile', 'guardian_name', 'guardian_occupation', 
            'temp_address', 'perm_address', 'dob', 'created_at', 'book_status'
        ];

        foreach ($allowedFilters as $filter) {
            if ($request->has($filter) && !empty($request->$filter)) {
                $query->where($filter, 'like', '%' . $request->$filter . '%');
            }
        }

        // Global Search (for the main search bar in frontend)
        if ($request->has('search') && !empty($request->search)) {
            $searchTerm = $request->search;
            $query->where(function($q) use ($searchTerm) {
                $q->where('first_name', 'like', "%{$searchTerm}%")
                  ->orWhere('last_name', 'like', "%{$searchTerm}%")
                  ->orWhereRaw("CONCAT(IFNULL(first_name, ''), ' ', IFNULL(last_name, '')) LIKE ?", ["%{$searchTerm}%"])
                  ->orWhere('enrollment_no', 'like', "%{$searchTerm}%")
                  ->orWhere('common_ent_no', 'like', "%{$searchTerm}%")
                  ->orWhere('student_code', 'like', "%{$searchTerm}%")
                  ->orWhere('mobile', 'like', "%{$searchTerm}%");
            });
        }

        // Special handling for 'student_name' (Full Name search)
        if ($request->has('student_name') && !empty($request->student_name)) {
            $nameSearch = $request->student_name;
            $query->where(function($q) use ($nameSearch) {
                $q->where('first_name', 'like', "%{$nameSearch}%")
                  ->orWhere('last_name', 'like', "%{$nameSearch}%")
                  ->orWhereRaw("CONCAT(IFNULL(first_name, ''), ' ', IFNULL(last_name, '')) LIKE ?", ["%{$nameSearch}%"]);
            });
        }

        // Special handling for package name
        if ($request->has('package_name') && !empty($request->input('package_name'))) {
            $packageSearch = $request->input('package_name');
            $query->whereHas('package', function($q) use ($packageSearch) {
                $q->where('package_name', 'like', '%' . $packageSearch . '%');
            });
        }

        // Special handling for batch name
        if ($request->has('batch_name') && !empty($request->input('batch_name'))) {
            $batchSearch = $request->input('batch_name');
            $query->whereHas('batches', function($q) use ($batchSearch) {
                $q->where('batch_name', 'like', '%' . $batchSearch . '%');
            });
        }

        // Special handling for offer name
        if ($request->has('offer_name') && !empty($request->input('offer_name'))) {
            $offerSearch = $request->input('offer_name');
            $query->whereHas('offer', function($q) use ($offerSearch) {
                $q->where('offer_name', 'like', '%' . $offerSearch . '%');
            });
        }

        // Special handling for payment status
        if ($request->has('payment_status') && !empty($request->input('payment_status'))) {
            $paymentStatus = $request->input('payment_status');
            $query->whereHas('fees', function($q) use ($paymentStatus) {
                $q->where('payment_status', $paymentStatus);
            });
        }

        // Dynamic Sorting (safely whitelisted)
        $sortOrder = strtolower((string) $request->input('sortOrder', 'desc')) === 'asc' ? 'asc' : 'desc';
        if ($request->filled('sortField')) {
            $sortField = $request->sortField;
            $allowedSorts = [
                'id', 'first_name', 'last_name', 'student_code', 'mobile', 'email',
                'gender', 'status', 'category', 'school_college_name', 'standard',
                'enrollment_no', 'common_ent_no', 'dob', 'created_at', 'book_status'
            ];
            if ($sortField === 'student_name') {
                $query->orderBy('first_name', $sortOrder);
            } elseif ($sortField === 'package.package_name') {
                $query->leftJoin('packages', 'students.package_id', '=', 'packages.id')
                      ->orderBy('packages.package_name', $sortOrder)
                      ->select('students.*');
            } elseif (in_array($sortField, $allowedSorts, true)) {
                $query->orderBy($sortField, $sortOrder);
            } else {
                $query->orderBy('id', 'desc');
            }
        } else {
            $query->orderBy('id', 'desc'); // Default sort
        }

        // Pagination
        $perPage = min(max((int) $request->input('per_page', 20), 1), 1000);
        $students = $query->paginate($perPage);
        PosController::attachBookSummariesToStudents($students->getCollection());
        
        return response()->json($students);
    }

    /**
     * Display the specified student with all related data.
     */
    public function show(string $id)
    {
        $student = Student::with([
            'package', 
            'batches.trainer', 
            'batches.course',
            'fees.package',
            'fees.payments', 
            'attendance', 
            'siblings', 
            'documents',
            'offer',
            'latestAdmissionWhatsappLog',
            'bookIssues.item'
        ])->findOrFail($id);

        PosController::attachBookSummariesToStudents([$student]);

        return response()->json($student);
    }

    /**
     * Store a newly created student in storage.
     */
    public function store(Request $request)
    {
        // Normalize FormData boolean strings ('true'/'false') cleanly before validation
        foreach (['send_whatsapp', 'send_whatsapp_parent'] as $boolField) {
            if ($request->has($boolField) && is_string($request->input($boolField))) {
                $val = strtolower(trim($request->input($boolField)));
                if ($val === 'true') {
                    $request->merge([$boolField => '1']);
                } elseif ($val === 'false') {
                    $request->merge([$boolField => '0']);
                }
            }
        }

        // Normalize single Full Name field or legacy first_name + last_name cleanly before validation
        if ($request->filled('full_name')) {
            $request->merge([
                'first_name' => trim((string) $request->input('full_name')),
                'last_name' => '',
            ]);
        } else {
            $request->merge([
                'first_name' => trim((string) ($request->input('first_name') ?? '')),
                'last_name' => trim((string) ($request->input('last_name') ?? '')),
            ]);
        }

        $validated = $request->validate([
            'full_name' => 'nullable|string|max:255',
            'first_name' => 'required|string|max:255',
            'last_name' => 'nullable|string|max:255',
            'enrollment_no' => 'nullable|string|unique:students,enrollment_no',
            'common_ent_no' => 'nullable|string|unique:students,common_ent_no',
            'offer_id' => 'nullable|integer|exists:offers,id',
            'gender' => 'required|string',
            'dob' => 'required|date',
            'email' => 'nullable|email',
            'mobile' => 'required|string',
            'category' => 'nullable|string',
            'school_college_name' => 'nullable|string',
            'standard' => 'nullable|string',
            'company_name' => 'nullable|string',
            'manager_name' => 'nullable|string',
            'guardian_name' => 'nullable|string',
            'guardian_occupation' => 'nullable|string',
            'guardian_mobile' => 'nullable|string',
            'father_name' => 'nullable|string',
            'father_mobile' => 'nullable|string',
            'temp_address' => 'nullable|string',
            'perm_address' => 'nullable|string',
            'remarks' => 'nullable|string',
            'package_id' => 'nullable|integer|exists:packages,id',
            'batch_ids' => 'nullable|string', // JSON string array of batch IDs
            'status' => 'nullable|string',
            'device_user_id' => 'nullable|string',
            'lead_id' => 'nullable|integer|exists:student_leads,id',
            'direct_enquiry_id' => 'nullable|integer|exists:direct_enquiries,id',
            'send_whatsapp' => 'nullable|boolean',
            'send_whatsapp_parent' => 'nullable|boolean',
            'manual_discount' => 'nullable|numeric|min:0',
            'merit_mark' => 'nullable|numeric',
            'initial_payment_amount' => 'nullable|numeric|min:0',
            'payment_date' => 'nullable|date',
            'payment_mode' => 'nullable|string|max:50',
            'reference_no' => 'nullable|string|max:255',
            'manual_bill_no' => 'nullable|string|max:100',
        ]);

        try {
            DB::beginTransaction();

            $lead = null;
            if (!empty($validated['lead_id'])) {
                $lead = \App\Models\StudentLead::lockForUpdate()->find($validated['lead_id']);
                if ($lead && !empty($lead->converted_student_id)) {
                    DB::rollBack();
                    return response()->json([
                        'message' => 'This school lead has already been converted to an enrolled student.',
                        'errors' => ['lead_id' => ['Already converted to student ID #' . $lead->converted_student_id]]
                    ], 422);
                }
            }

            $directEnquiry = null;
            if (!empty($validated['direct_enquiry_id'])) {
                $directEnquiry = \App\Models\DirectEnquiry::lockForUpdate()->find($validated['direct_enquiry_id']);
                if ($directEnquiry && !empty($directEnquiry->converted_student_id)) {
                    DB::rollBack();
                    return response()->json([
                        'message' => 'This direct enquiry has already been converted to an enrolled student.',
                        'errors' => ['direct_enquiry_id' => ['Already converted to student ID #' . $directEnquiry->converted_student_id]]
                    ], 422);
                }
            }

            // Auto-generate student code [YY][MM][P][XXXX]
            $year = date('y');
            $month = date('m');
            $packageInitial = 'N';

            if (!empty($validated['package_id'])) {
                $package = \App\Models\Package::find($validated['package_id']);
                if ($package && !empty($package->package_name)) {
                    $packageInitial = strtoupper(substr($package->package_name, 0, 1));
                }
            }

            $latestStudent = Student::latest('id')->first();
            $nextId = $latestStudent ? $latestStudent->id + 1 : 1;
            
            do {
                $sequentialCode = str_pad($nextId, 4, '0', STR_PAD_LEFT);
                $studentCode = $year . $month . $packageInitial . $sequentialCode;
                $nextId++;
            } while (Student::where('student_code', $studentCode)->exists());

            // Handle photo upload
            $photoPath = null;
            if ($request->hasFile('photo')) {
                $photoPath = $request->file('photo')->store('students/photos', 'public');
            }

            // Create student
            $studentData = array_merge($validated, [
                'student_code' => $studentCode,
                'photo' => $photoPath,
                'last_name' => (string) ($validated['last_name'] ?? ''),
            ]);
            
            // Remove non-student-table fields before Student::create()
            unset(
                $studentData['full_name'],
                $studentData['batch_ids'],
                $studentData['lead_id'],
                $studentData['direct_enquiry_id'],
                $studentData['send_whatsapp'],
                $studentData['send_whatsapp_parent'],
                $studentData['manual_discount'],
                $studentData['merit_mark'],
                $studentData['initial_payment_amount'],
                $studentData['payment_date'],
                $studentData['payment_mode'],
                $studentData['reference_no'],
                $studentData['manual_bill_no']
            );
            
            $student = Student::create($studentData);

            // Auto-generate Fee Ledger if package is assigned
            if ($request->filled('package_id')) {
                $package = \App\Models\Package::find($request->package_id);
                if ($package) {
                    $totalAmount = $package->final_amount ?? 0;
                    $manualDiscount = (float) $request->input('manual_discount', 0);
                    $offerDiscount = 0;

                    if ($request->filled('offer_id')) {
                        $offer = \App\Models\Offer::find($request->offer_id);
                        if ($offer) {
                            if ($offer->is_merit_based && $request->filled('merit_mark')) {
                                $mark = (float) $request->input('merit_mark');
                                $meritBrackets = is_array($offer->merit_brackets) ? $offer->merit_brackets : json_decode($offer->merit_brackets, true);
                                if (is_array($meritBrackets)) {
                                    foreach ($meritBrackets as $bracket) {
                                        if (isset($bracket['from_mark'], $bracket['to_mark'], $bracket['percentage'])) {
                                            if ($mark >= $bracket['from_mark'] && $mark <= $bracket['to_mark']) {
                                                $offerDiscount = ($totalAmount * ($bracket['percentage'] / 100));
                                                break;
                                            }
                                        }
                                    }
                                }
                            } elseif (!$offer->is_merit_based) {
                                $offerDiscount = ($totalAmount * ($offer->discount_percentage / 100));
                            }
                        }
                    }

                    $totalDiscount = $manualDiscount + $offerDiscount;
                    $finalAmount = $totalAmount - $totalDiscount;

                    $fee = \App\Models\Fee::create([
                        'student_id' => $student->id,
                        'package_id' => $package->id,
                        'total_amount' => $totalAmount,
                        'discount' => $totalDiscount,
                        'final_amount' => $finalAmount,
                        'paid_amount' => 0,
                        'pending_amount' => $finalAmount,
                        'payment_status' => 'Pending'
                    ]);

                    // Process Initial Payment
                    $initialPaymentAmount = (float) $request->input('initial_payment_amount', 0);
                    if ($initialPaymentAmount > 0) {
                        $manualBillNo = $request->filled('manual_bill_no')
                            ? trim((string) $request->input('manual_bill_no'))
                            : null;
                        $referenceNo = $request->filled('reference_no')
                            ? trim((string) $request->input('reference_no'))
                            : null;

                        \App\Models\Payment::create([
                            'fee_id' => $fee->id,
                            'receipt_no' => \App\Models\Payment::generateUniqueReceiptNo(),
                            'amount' => $initialPaymentAmount,
                            'payment_date' => $request->input('payment_date', now()->toDateString()),
                            'payment_mode' => $request->input('payment_mode', 'Cash'),
                            'reference_no' => $referenceNo,
                            'manual_bill_no' => $manualBillNo !== '' ? $manualBillNo : null,
                        ]);

                        $fee->paid_amount = $initialPaymentAmount;
                        $fee->pending_amount = $fee->final_amount - $fee->paid_amount;
                        $fee->payment_status = $fee->pending_amount <= 0 ? 'Paid' : 'Partial';
                        $fee->save();
                    }
                }
            }
            // Attach to batches if provided
            if ($request->filled('batch_ids')) {
                $batchIds = json_decode($request->batch_ids, true);
                if (is_array($batchIds) && count($batchIds) > 0) {
                    $student->batches()->attach($batchIds);
                }
            }

            // Handle siblings (assuming passed as JSON string from FormData)
            if ($request->filled('siblings')) {
                $siblings = json_decode($request->siblings, true);
                if (is_array($siblings)) {
                    foreach ($siblings as $sibling) {
                        StudentSibling::create([
                            'student_id' => $student->id,
                            'sibling_name' => $sibling['sibling_name'] ?? '',
                            'relationship' => $sibling['relationship'] ?? null,
                            'dob' => !empty($sibling['dob']) ? $sibling['dob'] : null,
                            'category' => $sibling['category'] ?? null,
                            'school_company' => $sibling['school_company'] ?? null,
                            'standard' => $sibling['standard'] ?? null,
                            'manager_name' => $sibling['manager_name'] ?? null,
                            'mobile' => $sibling['mobile'] ?? null,
                        ]);
                    }
                }
            }

            // Handle multiple documents
            if ($request->hasFile('documents')) {
                foreach ($request->file('documents') as $key => $file) {
                    $path = $file->store('students/documents', 'public');
                    // We assume document names are passed via a corresponding array 'document_names'
                    $docNames = $request->input('document_names');
                    $docName = (is_array($docNames) && isset($docNames[$key])) ? $docNames[$key] : 'Document ' . ($key + 1);
                    
                    StudentDocument::create([
                        'student_id' => $student->id,
                        'document_name' => $docName,
                        'file_path' => $path
                    ]);
                }
            }

            // If this student was converted from a school lead, mark the lead as Admitted
            if ($lead) {
                $lead->update([
                    'lead_status' => 'Admitted',
                    'converted_student_id' => $student->id,
                    'converted_at' => now(),
                ]);
            }

            // If this student was converted from a direct enquiry, mark the enquiry as Admitted
            if ($directEnquiry) {
                $directEnquiry->update([
                    'lead_status' => 'Admitted',
                    'converted_student_id' => $student->id,
                    'converted_at' => now(),
                ]);
            }

            DB::commit();

            // Send Admission Confirmation WhatsApp strictly AFTER DB::commit() so admission never fails on gateway error
            $whatsappResult = [
                'success' => true,
                'status' => 'skipped',
                'phone' => $student->mobile,
                'message_id' => null,
                'error' => null,
            ];

            try {
                $whatsAppService = app(WhatsAppService::class);
                $waConfig = $whatsAppService->getConfig();
                $shouldSend = $request->has('send_whatsapp')
                    ? $request->boolean('send_whatsapp')
                    : (bool) $waConfig['whatsapp_auto_new_admission'];
                $shouldSendParent = $request->has('send_whatsapp_parent')
                    ? $request->boolean('send_whatsapp_parent')
                    : true;

                if (!$waConfig['whatsapp_enabled']) {
                    $whatsappResult = $whatsAppService->logSkippedNewAdmission(
                        $student,
                        'Global WhatsApp integration disabled in Settings',
                        $request->user()?->id
                    );
                } elseif (!$shouldSend) {
                    $whatsappResult = $whatsAppService->logSkippedNewAdmission(
                        $student,
                        'Disabled by per-entry toggle or auto-send setting',
                        $request->user()?->id
                    );
                } else {
                    $whatsappResult = $whatsAppService->sendNewAdmissionConfirmation(
                        $student,
                        $request->user()?->id,
                        $shouldSendParent
                    );
                }
            } catch (\Throwable $waEx) {
                Log::warning('Post-commit Student admission WhatsApp failed: ' . $waEx->getMessage());
                $whatsappResult = [
                    'success' => false,
                    'status' => 'failed',
                    'phone' => $student->mobile,
                    'message_id' => null,
                    'error' => $waEx->getMessage(),
                ];
            }

            return response()->json(
                array_merge(
                    $student->load(['package', 'batches', 'siblings', 'documents', 'latestAdmissionWhatsappLog'])->toArray(),
                    ['whatsapp' => $whatsappResult]
                ),
                201
            );

        } catch (ValidationException $e) {
            DB::rollBack();
            throw $e;
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Manually send or resend admission confirmation WhatsApp message for an existing student.
     */
    public function sendWhatsApp(int|string $id, Request $request, WhatsAppService $whatsAppService)
    {
        $student = Student::findOrFail($id);
        $config = $whatsAppService->getConfig();

        if (!$config['whatsapp_enabled']) {
            return response()->json([
                'success' => false,
                'message' => 'WhatsApp integration is currently disabled in Settings.',
                'whatsapp' => [
                    'status' => 'skipped',
                    'phone' => $student->mobile,
                    'error' => 'Global WhatsApp integration is disabled in Settings.',
                ],
            ], 422);
        }

        $result = $whatsAppService->sendNewAdmissionConfirmation(
            $student,
            $request->user()?->id,
            $request->boolean('send_whatsapp_parent', true)
        );

        return response()->json([
            'success' => $result['success'],
            'message' => $result['success']
                ? 'Admission WhatsApp message sent to ' . $result['phone']
                : ('Failed to send WhatsApp message: ' . ($result['error'] ?? 'Unknown error')),
            'whatsapp' => $result,
        ], $result['success'] ? 200 : 422);
    }

    /**
     * Update the specified student in storage.
     */
    public function update(Request $request, string $id)
    {
        try {
            DB::beginTransaction();

            $student = Student::findOrFail($id);

            $studentData = $request->except(['siblings', 'documents', 'document_names', 'deleted_document_ids', 'delete_photo']);

            if ($request->filled('full_name')) {
                $studentData['first_name'] = trim((string) $request->input('full_name'));
                $studentData['last_name'] = '';
            } elseif (array_key_exists('last_name', $studentData) && $studentData['last_name'] === null) {
                $studentData['last_name'] = '';
            }
            unset($studentData['full_name']);
            
            if (empty($studentData['offer_id'])) {
                $studentData['offer_id'] = null;
            }
            if (empty($studentData['package_id'])) {
                $studentData['package_id'] = null;
            }

            $batch_ids_json = $studentData['batch_ids'] ?? null;
            unset($studentData['batch_ids']);

            // Detect if package has changed. If so, delete the old fee ledger to allow a fresh start.
            $oldPackageId = $student->package_id;
            $newPackageId = $studentData['package_id'] ?? null;

            if ($oldPackageId && $newPackageId && $oldPackageId != $newPackageId) {
                \App\Models\Fee::where('student_id', $student->id)
                               ->where('package_id', $oldPackageId)
                               ->delete();
            }

            // Handle photo deletion or replacement
            if ($request->input('delete_photo') === 'true' || $request->hasFile('photo')) {
                if ($student->photo) {
                    Storage::disk('public')->delete($student->photo);
                }
                $studentData['photo'] = null;
            }

            if ($request->hasFile('photo')) {
                $studentData['photo'] = $request->file('photo')->store('students/photos', 'public');
            }

            $student->update($studentData);

            // Handle document deletion
            if ($request->has('deleted_document_ids')) {
                $deletedDocIds = is_string($request->input('deleted_document_ids')) 
                    ? json_decode($request->input('deleted_document_ids'), true) 
                    : $request->input('deleted_document_ids');
                
                if (is_array($deletedDocIds) && count($deletedDocIds) > 0) {
                    $docsToDelete = StudentDocument::whereIn('id', $deletedDocIds)->where('student_id', $student->id)->get();
                    foreach ($docsToDelete as $doc) {
                        Storage::disk('public')->delete($doc->file_path);
                        $doc->delete();
                    }
                }
            }

            // Handle batches
            if ($request->has('batch_ids')) {
                if (empty($batch_ids_json)) {
                    $student->batches()->detach();
                } else {
                    $batchIds = json_decode($batch_ids_json, true);
                    if (is_array($batchIds)) {
                        $student->batches()->sync($batchIds);
                    }
                }
            }

            // Handle documents
            if ($request->hasFile('documents')) {
                foreach ($request->file('documents') as $key => $file) {
                    $path = $file->store('students/documents', 'public');
                    $docNames = $request->input('document_names');
                    $docName = (is_array($docNames) && isset($docNames[$key])) ? $docNames[$key] : 'Document ' . ($key + 1);
                    
                    \App\Models\StudentDocument::create([
                        'student_id' => $student->id,
                        'document_name' => $docName,
                        'file_path' => $path
                    ]);
                }
            }

            // Auto-generate Fee Ledger if package is assigned and it does NOT exist
            if ($request->filled('package_id')) {
                $package = \App\Models\Package::find($request->package_id);
                $feeExists = \App\Models\Fee::where('student_id', $student->id)
                                            ->where('package_id', $package->id)
                                            ->exists();

                if ($package && !$feeExists && $request->has('initial_payment_amount')) {
                    $totalAmount = $package->final_amount ?? 0;
                    $manualDiscount = (float) $request->input('manual_discount', 0);
                    $offerDiscount = 0;

                    if ($request->filled('offer_id')) {
                        $offer = \App\Models\Offer::find($request->offer_id);
                        if ($offer) {
                            if ($offer->is_merit_based && $request->filled('merit_mark')) {
                                $mark = (float) $request->input('merit_mark');
                                $meritBrackets = is_array($offer->merit_brackets) ? $offer->merit_brackets : json_decode($offer->merit_brackets, true);
                                if (is_array($meritBrackets)) {
                                    foreach ($meritBrackets as $bracket) {
                                        if (isset($bracket['from_mark'], $bracket['to_mark'], $bracket['percentage'])) {
                                            if ($mark >= $bracket['from_mark'] && $mark <= $bracket['to_mark']) {
                                                $offerDiscount = ($totalAmount * ($bracket['percentage'] / 100));
                                                break;
                                            }
                                        }
                                    }
                                }
                            } elseif (!$offer->is_merit_based) {
                                $offerDiscount = ($totalAmount * ($offer->discount_percentage / 100));
                            }
                        }
                    }

                    $totalDiscount = $manualDiscount + $offerDiscount;
                    $finalAmount = $totalAmount - $totalDiscount;

                    $fee = \App\Models\Fee::create([
                        'student_id' => $student->id,
                        'package_id' => $package->id,
                        'total_amount' => $totalAmount,
                        'discount' => $totalDiscount,
                        'final_amount' => $finalAmount,
                        'paid_amount' => 0,
                        'pending_amount' => $finalAmount,
                        'payment_status' => 'Pending'
                    ]);

                    // Process Initial Payment
                    $initialPaymentAmount = (float) $request->input('initial_payment_amount', 0);
                    if ($initialPaymentAmount > 0) {
                        $manualBillNo = $request->filled('manual_bill_no')
                            ? trim((string) $request->input('manual_bill_no'))
                            : null;
                        $referenceNo = $request->filled('reference_no')
                            ? trim((string) $request->input('reference_no'))
                            : null;

                        \App\Models\Payment::create([
                            'fee_id' => $fee->id,
                            'receipt_no' => \App\Models\Payment::generateUniqueReceiptNo(),
                            'amount' => $initialPaymentAmount,
                            'payment_date' => $request->input('payment_date', now()->toDateString()),
                            'payment_mode' => $request->input('payment_mode', 'Cash'),
                            'reference_no' => $referenceNo,
                            'manual_bill_no' => $manualBillNo !== '' ? $manualBillNo : null,
                        ]);

                        $fee->paid_amount = $initialPaymentAmount;
                        $fee->pending_amount = $fee->final_amount - $fee->paid_amount;
                        $fee->payment_status = $fee->pending_amount <= 0 ? 'Paid' : 'Partial';
                        $fee->save();
                    }
                }
            }

            // Handle siblings
            if ($request->has('siblings')) {
                // Delete old siblings
                $student->siblings()->delete();
                
                $siblings = is_string($request->siblings) ? json_decode($request->siblings, true) : $request->siblings;
                if (is_array($siblings)) {
                    foreach ($siblings as $sibling) {
                        StudentSibling::create([
                            'student_id' => $student->id,
                            'sibling_name' => $sibling['sibling_name'] ?? '',
                            'relationship' => $sibling['relationship'] ?? null,
                            'dob' => !empty($sibling['dob']) ? $sibling['dob'] : null,
                            'category' => $sibling['category'] ?? null,
                            'school_company' => $sibling['school_company'] ?? null,
                            'standard' => $sibling['standard'] ?? null,
                            'manager_name' => $sibling['manager_name'] ?? null,
                            'mobile' => $sibling['mobile'] ?? null,
                        ]);
                    }
                }
            }

            DB::commit();
            return response()->json($student->load(['package', 'batches', 'siblings', 'documents', 'offer']), 200);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Import legacy students from a CSV file (Custom Format).
     */
    public function importCsv(Request $request)
    {
        $request->validate([
            'file' => 'required|mimes:csv,txt'
        ]);

        $file = $request->file('file');
        $handle = fopen($file->getRealPath(), 'r');
        $bom = fread($handle, 3);
        if ($bom !== "\xEF\xBB\xBF") {
            rewind($handle);
        }
        $headers = fgetcsv($handle);
        
        if (!$headers) {
            return response()->json(['error' => 'Empty CSV file.'], 400);
        }

        $headers = array_map(function($h) { return trim(strtolower($h)); }, $headers);
        
        // Custom Columns Based on User's Excel
        $colName = array_search('name', $headers);
        $colMobNo = array_search('mob.no', $headers);
        $colDoj = array_search('doj', $headers);
        $colCourse = array_search('course', $headers);
        $colENo = array_search('e.no', $headers);
        $colFees = array_search('fees', $headers);
        $colPaid = array_search('paid', $headers);
        $colGender = array_search('gender', $headers);

        if ($colName === false || $colMobNo === false || $colCourse === false || $colFees === false) {
            return response()->json(['error' => 'Missing required custom columns (NAME, MOB.NO, COURSE, fees).'], 400);
        }

        $imported = 0;
        
        DB::beginTransaction();
        try {
            while (($row = fgetcsv($handle)) !== false) {
                if (!isset($row[$colName]) || empty(trim($row[$colName])) || empty(trim($row[$colMobNo]))) {
                    continue;
                }

                $mobile = trim($row[$colMobNo]);
                if (Student::where('mobile', $mobile)->exists()) {
                    continue; 
                }

                // Dynamic Package Lookup
                $courseName = trim($row[$colCourse]);
                $package = \App\Models\Package::where('package_name', 'LIKE', "%{$courseName}%")->first();
                
                // If package isn't found exactly, try finding the closest match or skip
                if (!$package) {
                    continue; // You could log this or handle it differently
                }

                // Date Parsing (handle DD.MM.YYYY and DD-MM-YYYY)
                $joiningDateStr = trim($row[$colDoj]);
                if (empty($joiningDateStr)) {
                    $joiningDate = now();
                } else {
                    $joiningDateStr = str_replace('.', '-', $joiningDateStr);
                    try {
                        $joiningDate = \Carbon\Carbon::parse($joiningDateStr);
                    } catch (\Exception $e) {
                        $joiningDate = now();
                    }
                }

                $year = $joiningDate->format('y');
                $month = $joiningDate->format('m');
                $packageInitial = strtoupper(substr($package->package_name, 0, 1));
                
                $count = Student::count();
                $sequentialCode = str_pad($count + 1, 4, '0', STR_PAD_LEFT);
                $studentCode = $year . $month . $packageInitial . $sequentialCode;

                $enrollmentNo = $colENo !== false && !empty(trim($row[$colENo])) ? trim($row[$colENo]) : $studentCode . 'O';
                
                $gender = 'Other';
                if ($colGender !== false && !empty(trim($row[$colGender]))) {
                    $g = strtoupper(trim($row[$colGender]));
                    if ($g === 'MALE' || $g === 'M') $gender = 'Male';
                    if ($g === 'FEMALE' || $g === 'F') $gender = 'Female';
                }

                // Create student
                $student = Student::create([
                    'first_name' => trim($row[$colName]),
                    'last_name' => '',
                    'mobile' => $mobile,
                    'package_id' => $package->id,
                    'student_code' => $studentCode,
                    'enrollment_no' => $enrollmentNo,
                    'gender' => $gender,
                    'dob' => '2000-01-01',
                    'status' => 'Active',
                    'created_at' => $joiningDate,
                    'updated_at' => $joiningDate
                ]);

                $totalAmount = (float) trim($row[$colFees]);
                $paidAmount = $colPaid !== false ? (float) trim($row[$colPaid]) : 0;
                
                $finalAmount = $totalAmount;
                $pendingAmount = $finalAmount - $paidAmount;

                $fee = \App\Models\Fee::create([
                    'student_id' => $student->id,
                    'package_id' => $package->id,
                    'total_amount' => $totalAmount,
                    'discount' => 0,
                    'final_amount' => $finalAmount,
                    'paid_amount' => $paidAmount,
                    'pending_amount' => $pendingAmount,
                    'payment_status' => $pendingAmount <= 0 ? 'Completed' : 'Pending',
                    'created_at' => $joiningDate,
                    'updated_at' => $joiningDate
                ]);

                if ($paidAmount > 0) {
                    \App\Models\Payment::create([
                        'fee_id' => $fee->id,
                        'amount' => $paidAmount,
                        'payment_date' => $joiningDate,
                        'payment_method' => 'Cash',
                        'reference_no' => 'LEGACY-IMPORT',
                        'created_at' => $joiningDate,
                        'updated_at' => $joiningDate
                    ]);
                }

                $imported++;
            }
            DB::commit();
            fclose($handle);
            return response()->json(['message' => "Successfully imported $imported students."], 200);
        } catch (\Exception $e) {
            DB::rollBack();
            fclose($handle);
            return response()->json(['error' => 'Import failed: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Update student photo via file upload or live webcam base64 snapshot.
     */
    public function updatePhoto(Request $request, string $id)
    {
        $student = Student::findOrFail($id);

        $request->validate([
            'photo' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:5120',
            'photo_data_url' => 'nullable|string',
        ]);

        if (!$request->hasFile('photo') && !$request->filled('photo_data_url')) {
            return response()->json([
                'success' => false,
                'message' => 'Please upload a photo or capture one from the webcam.',
            ], 422);
        }

        $newPath = null;

        if ($request->hasFile('photo')) {
            $newPath = $request->file('photo')->store('students/photos', 'public');
        } elseif ($request->filled('photo_data_url')) {
            $dataUrl = (string) $request->input('photo_data_url');
            if (!preg_match('/^data:image\/(png|jpe?g|webp);base64,(.+)$/i', $dataUrl, $matches)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid webcam image format.',
                ], 422);
            }

            $ext = strtolower($matches[1]) === 'jpeg' ? 'jpg' : strtolower($matches[1]);
            $binary = base64_decode($matches[2], true);
            if ($binary === false || strlen($binary) > 5 * 1024 * 1024) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid or oversized webcam image (max 5 MB).',
                ], 422);
            }

            $filename = 'students/photos/cam_' . $student->id . '_' . time() . '_' . \Illuminate\Support\Str::random(6) . '.' . $ext;
            Storage::disk('public')->put($filename, $binary);
            $newPath = $filename;
        }

        if (!empty($student->photo) && Storage::disk('public')->exists($student->photo)) {
            Storage::disk('public')->delete($student->photo);
        }

        $student->photo = $newPath;
        $student->save();

        return response()->json([
            'success' => true,
            'photo' => $student->photo,
            'photo_url' => asset('storage/' . ltrim($student->photo, '/')),
        ]);
    }

    /**
     * Upload a signed course-completion proof or student document.
     */
    public function uploadDocument(Request $request, string $id)
    {
        $student = Student::findOrFail($id);

        $validated = $request->validate([
            'document_name' => 'required|string|max:255',
            'file' => 'required|file|mimes:pdf,jpg,jpeg,png,webp|max:10240',
        ]);

        $filePath = $request->file('file')->store('students/documents', 'public');

        $document = StudentDocument::create([
            'student_id' => $student->id,
            'document_name' => trim($validated['document_name']),
            'file_path' => $filePath,
        ]);

        return response()->json([
            'success' => true,
            'document' => $document,
        ], 201);
    }

    /**
     * Delete a student document and remove its file from storage.
     */
    public function deleteDocument(string $id, string $docId)
    {
        $document = StudentDocument::where('student_id', $id)
            ->where('id', $docId)
            ->firstOrFail();

        if (!empty($document->file_path) && Storage::disk('public')->exists($document->file_path)) {
            Storage::disk('public')->delete($document->file_path);
        }

        $document->delete();

        return response()->json([
            'success' => true,
        ]);
    }

    /**
     * Safely delete an enrolled student, clean up stored files, unlink lead/enquiry conversions, and log activity.
     */
    public function destroy(Request $request, string $id)
    {
        DB::transaction(function () use ($request, $id) {
            $student = Student::with(['documents'])->findOrFail($id);
            $studentLabel = trim(($student->first_name ?? '') . ' ' . ($student->last_name ?? ''))
                . ' (' . ($student->enrollment_no ?: $student->student_code) . ')';

            if (!empty($student->photo) && Storage::disk('public')->exists($student->photo)) {
                Storage::disk('public')->delete($student->photo);
            }

            foreach ($student->documents as $doc) {
                if (!empty($doc->file_path) && Storage::disk('public')->exists($doc->file_path)) {
                    Storage::disk('public')->delete($doc->file_path);
                }
            }

            if (\Illuminate\Support\Facades\Schema::hasTable('student_leads')) {
                \App\Models\StudentLead::where('converted_student_id', $student->id)
                    ->update(['converted_student_id' => null]);
            }

            if (\Illuminate\Support\Facades\Schema::hasTable('direct_enquiries')) {
                \App\Models\DirectEnquiry::where('converted_student_id', $student->id)
                    ->update(['converted_student_id' => null]);
            }

            $student->delete();

            if (\Illuminate\Support\Facades\Schema::hasTable('activity_logs')) {
                \App\Models\ActivityLog::create([
                    'user_id' => $request->user()?->id,
                    'module_name' => 'students',
                    'action' => "Deleted student {$studentLabel} (ID #{$id})",
                    'ip_address' => $request->ip(),
                ]);
            }
        });

        return response()->json([
            'success' => true,
            'message' => 'Student deleted successfully.',
        ]);
    }
}
