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
            'batches', 
            'fees', 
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
            ]);

            // Auto-generate student code
            $count = Student::count();
            $studentCode = 'CSC-STU-' . str_pad($count + 1, 4, '0', STR_PAD_LEFT);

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

            $studentData = $request->except(['siblings', 'documents', 'document_names']);
            $student->update($studentData);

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
