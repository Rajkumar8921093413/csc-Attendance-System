<?php

namespace App\Http\Controllers;

use App\Models\Batch;
use Illuminate\Http\Request;

class BatchController extends Controller
{
    /**
     * Display a listing of the batches.
     */
    public function index()
    {
        // Eager load package, trainer, and students to provide rich data to the frontend
        $batches = Batch::with(['package', 'trainer', 'students'])->orderBy('created_at', 'desc')->get();
        return response()->json($batches);
    }

    /**
     * Store a newly created batch in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'batch_name' => 'required|string|max:255',
            'package_id' => 'required|exists:packages,id',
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

        $batch = Batch::create($validated);

        if ($request->has('student_ids')) {
            $batch->students()->sync($request->student_ids);
        }

        $batch->load(['package', 'trainer', 'students']);

        return response()->json($batch, 201);
    }

    /**
     * Display the specified batch.
     */
    public function show($id)
    {
        $batch = Batch::with(['package', 'trainer', 'students'])->findOrFail($id);
        return response()->json($batch);
    }

    /**
     * Update the specified batch in storage.
     */
    public function update(Request $request, $id)
    {
        $batch = Batch::findOrFail($id);

        $validated = $request->validate([
            'batch_name' => 'required|string|max:255',
            'package_id' => 'required|exists:packages,id',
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

        $batch->update($validated);

        if ($request->has('student_ids')) {
            $batch->students()->sync($request->student_ids);
        }

        $batch->load(['package', 'trainer', 'students']);

        return response()->json($batch);
    }

    /**
     * Remove the specified batch from storage.
     */
    public function destroy($id)
    {
        $batch = Batch::findOrFail($id);
        $batch->delete();

        return response()->json(['message' => 'Batch deleted successfully']);
    }
}
