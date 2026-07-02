<?php

namespace App\Http\Controllers;

use App\Models\Student;
use App\Models\Batch;
use App\Models\StudentSibling;
use App\Models\StudentDocument;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class StudentController extends Controller
{
    /**
     * Display a listing of students along with their selected packages.
     */
    public function index(Request $request)
    {
        $query = Student::with('package')->orderBy('id', 'desc');

        if ($request->has('search') && !empty($request->search)) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('first_name', 'like', "%{$search}%")
                  ->orWhere('last_name', 'like', "%{$search}%")
                  ->orWhere('student_code', 'like', "%{$search}%");
            });
        }

        if ($request->has('category') && $request->category !== 'All') {
            $query->where('category', $request->category);
        }

        // Return 15 records per page with metadata
        $students = $query->paginate(15);
        return response()->json($students);
    }

    /**
     * Display the specified student with all related data.
     */
    public function show($id)
    {
        $student = Student::with([
            'package', 
            'batches.trainer', 
            'batches.package',
            'fees.package',
            'fees.payments', 
            'attendance', 
            'siblings', 
            'documents',
            'offer'
        ])->findOrFail($id);

        return response()->json($student);
    }

    /**
     * Store a newly created student in storage.
     */
    public function store(Request $request)
    {
        try {
            DB::beginTransaction();

            $validated = $request->validate([
                'first_name' => 'required|string|max:255',
                'last_name' => 'required|string|max:255',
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
                'batch_id' => 'nullable|integer|exists:batches,id',
                'status' => 'nullable|string',
            ]);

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

            $count = Student::count();
            $sequentialCode = str_pad($count + 1, 4, '0', STR_PAD_LEFT);
            $studentCode = $year . $month . $packageInitial . $sequentialCode;

            // Handle photo upload
            $photoPath = null;
            if ($request->hasFile('photo')) {
                $photoPath = $request->file('photo')->store('students/photos', 'public');
            }

            // Create student
            $studentData = array_merge($validated, [
                'student_code' => $studentCode,
                'photo' => $photoPath,
            ]);
            
            // Remove batch_id from studentData since it's not a column in students table
            unset($studentData['batch_id']);
            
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
                    $initialPaymentAmount = $request->input('initial_payment_amount', 0);
                    if ($initialPaymentAmount > 0) {
                        \App\Models\Payment::create([
                            'fee_id' => $fee->id,
                            'amount' => $initialPaymentAmount,
                            'payment_date' => $request->input('payment_date', now()->toDateString()),
                            'payment_mode' => $request->input('payment_mode', 'Cash'),
                            'reference_no' => $request->input('reference_no', null),
                        ]);

                        $fee->paid_amount = $initialPaymentAmount;
                        $fee->pending_amount = $fee->final_amount - $fee->paid_amount;
                        $fee->payment_status = $fee->pending_amount <= 0 ? 'Paid' : 'Partial';
                        $fee->save();
                    }
                }
            }
            // Attach to batch if provided
            if ($request->filled('batch_id')) {
                $batch = Batch::find($request->batch_id);
                if ($batch) {
                    $batch->students()->attach($student->id);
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
                            'dob' => $sibling['dob'] ?? null,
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

            DB::commit();
            return response()->json($student->load(['package', 'batches', 'siblings', 'documents']), 201);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Update the specified student in storage.
     */
    public function update(Request $request, $id)
    {
        try {
            DB::beginTransaction();

            $student = Student::findOrFail($id);

            $studentData = $request->except(['siblings', 'documents', 'document_names', 'deleted_document_ids', 'delete_photo']);
            
            if (empty($studentData['offer_id'])) {
                $studentData['offer_id'] = null;
            }
            if (empty($studentData['package_id'])) {
                $studentData['package_id'] = null;
            }

            $batch_id = $studentData['batch_id'] ?? null;
            unset($studentData['batch_id']);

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
            if ($request->has('batch_id')) {
                if (empty($batch_id)) {
                    $student->batches()->detach();
                } else {
                    $student->batches()->sync([$batch_id]);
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
                            'dob' => $sibling['dob'] ?? null,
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
}
