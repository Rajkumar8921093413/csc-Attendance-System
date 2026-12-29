<?php

namespace App\Http\Controllers;

use App\Models\Batch;
use Illuminate\Http\Request;

class BatchController extends Controller
{
    /**
     * Display a listing of the batches.
     */
    public function list(Request $request)
    {
        $query = Batch::select('id', 'batch_name', 'course_id', 'trainer_id', 'status', 'start_time', 'end_time', 'start_date', 'end_date', 'room_name')
            ->whereIn('status', ['active', 'Active', 'upcoming', 'Upcoming']);
            
        if ($request->has('search')) {
            $query->where('batch_name', 'like', '%' . $request->input('search') . '%');
        }
        
        if ($request->has('trainer_id')) {
            $query->where('trainer_id', $request->input('trainer_id'));
        }
        
        $batches = $query->with('trainer:id,name')->orderBy('id', 'desc')->limit(1000)->get();
        return response()->json($batches);
    }

    public function index(Request $request)
    {
        $query = Batch::with(['course', 'trainer', 'students'])->orderBy('id', 'desc');
        
        if ($request->has('search')) {
            $search = $request->input('search');
            $query->where('batch_name', 'like', "%{$search}%");
        }

        $batches = $query->paginate(15);
        return response()->json($batches);
    }

    /**
     * Store a newly created batch in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'batch_name' => 'required|string|max:255',
            'course_id' => 'required|exists:courses,id',
            'trainer_id' => 'required|exists:staff,id',
            'room_name' => 'nullable|string|max:100',
            'start_date' => 'required|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
            'start_time' => 'required|string',
            'end_time' => 'required|string',
            'max_students' => 'required|integer|min:1',
            'status' => 'required|string|in:Active,Completed,Upcoming,Cancelled',
            'student_ids' => 'nullable|array',
            'student_ids.*' => 'exists:students,id'
        ]);
        if ($this->checkTrainerOverlap(
            $validated['trainer_id'],
            $validated['start_date'],
            $validated['end_date'] ?? null,
            $validated['start_time'],
            $validated['end_time']
        )) {
            return response()->json(['message' => 'The selected trainer is already assigned to another batch during this date and time.'], 422);
        }

        $batch = Batch::create($validated);

        if ($request->has('student_ids')) {
            $batch->students()->sync($request->student_ids);
        }

        $batch->load(['course', 'trainer', 'students']);

        return response()->json($batch, 201);
    }

    /**
     * Display the specified batch.
     */
    public function show(int|string $id)
    {
        $batch = Batch::with(['course', 'trainer', 'students'])->findOrFail($id);
        return response()->json($batch);
    }

    /**
     * Update the specified batch in storage.
     */
    public function update(Request $request, int|string $id)
    {
        $batch = Batch::findOrFail($id);

        $validated = $request->validate([
            'batch_name' => 'required|string|max:255',
            'course_id' => 'required|exists:courses,id',
            'trainer_id' => 'required|exists:staff,id',
            'room_name' => 'nullable|string|max:100',
            'start_date' => 'required|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
            'start_time' => 'required|string',
            'end_time' => 'required|string',
            'max_students' => 'required|integer|min:1',
            'status' => 'required|string|in:Active,Completed,Upcoming,Cancelled',
            'student_ids' => 'nullable|array',
            'student_ids.*' => 'exists:students,id'
        ]);
        if ($this->checkTrainerOverlap(
            $validated['trainer_id'],
            $validated['start_date'],
            $validated['end_date'] ?? null,
            $validated['start_time'],
            $validated['end_time'],
            $id
        )) {
            return response()->json(['message' => 'The selected trainer is already assigned to another batch during this date and time.'], 422);
        }

        $batch->update($validated);

        if ($request->has('student_ids')) {
            $batch->students()->sync($request->student_ids);
        }

        $batch->load(['course', 'trainer', 'students']);

        return response()->json($batch);
    }

    /**
     * Remove the specified batch from storage.
     */
    public function destroy(int|string $id)
    {
        $batch = Batch::findOrFail($id);
        $batch->delete();

        return response()->json(['message' => 'Batch deleted successfully']);
    }

    /**
     * Helper to check if a trainer is already booked for another batch in the same date/time range.
     */
    private function checkTrainerOverlap(int|string $trainerId, string $startDate, ?string $endDate, string $startTime, string $endTime, int|string|null $ignoreBatchId = null)
    {
        $query = Batch::where('trainer_id', $trainerId)
            ->where(function($q) use ($startDate, $endDate) {
                // Check if dates overlap: A.start <= B.end AND A.end >= B.start
                $q->where('start_date', '<=', $endDate ?: '2099-12-31')
                  ->where(function($sub) use ($startDate) {
                      $sub->where('end_date', '>=', $startDate)
                          ->orWhereNull('end_date');
                  });
            })
            ->where(function($q) use ($startTime, $endTime) {
                // Check if times overlap: A.start < B.end AND A.end > B.start
                $q->where('start_time', '<', $endTime)
                  ->where('end_time', '>', $startTime);
            });

        if ($ignoreBatchId) {
            $query->where('id', '!=', $ignoreBatchId);
        }

        return $query->exists();
    }

    /**
     * Get students enrolled in a specific course
     */
    public function getStudentsByCourse(int|string $courseId)
    {
        // Find all packages that contain this course
        $packageIds = \App\Models\Package::whereHas('courses', function($q) use ($courseId) {
            $q->where('course_id', $courseId);
        })->pluck('id');

        // Get students who have enrolled in any of those packages
        $students = \App\Models\Student::with(['package', 'batches.trainer'])
            ->whereIn('package_id', $packageIds)
            ->get();

        return response()->json($students);
    }
}
