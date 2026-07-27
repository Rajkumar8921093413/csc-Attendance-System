<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\CourseTopic;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CourseController extends Controller
{
    /**
     * Display a listing of courses.
     */
    public function list()
    {
        $courses = Course::select('id', 'course_name as name')->orderBy('course_name', 'asc')->get();
        return response()->json($courses);
    }

    public function index(Request $request)
    {
        $query = Course::with(['topics' => function ($q) {
            $q->orderBy('topic_order', 'asc');
        }]);

        if ($request->has('search')) {
            $search = $request->input('search');
            $query->where('course_name', 'like', "%{$search}%");
        }

        $courses = $query->paginate(15);
        return response()->json($courses);
    }

    /**
     * Store a newly created course in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'category' => 'required|string|max:255',
            'description' => 'nullable|string',
            'duration' => 'required|string|max:255',
            'hours' => 'required|integer|min:1',
            'topics' => 'required|array',
            'topics.*' => 'required|string|max:255',
        ]);

        return DB::transaction(function () use ($validated) {
            $course = Course::create([
                'course_name' => $validated['name'],
                'description' => $validated['description'],
                'duration' => $validated['duration'],
                'total_hours' => $validated['hours'],
                'level' => $validated['category'], // We map frontend 'category' to backend 'level' column
                'status' => 'Active',
            ]);

            foreach ($validated['topics'] as $index => $topicName) {
                CourseTopic::create([
                    'course_id' => $course->id,
                    'topic_name' => $topicName,
                    'topic_order' => $index + 1,
                ]);
            }

            return response()->json($course->load('topics'), 201);
        });
    }

    /**
     * Update the specified course in storage.
     */
    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'category' => 'required|string|max:255',
            'description' => 'nullable|string',
            'duration' => 'required|string|max:255',
            'hours' => 'required|integer|min:1',
            'topics' => 'required|array',
            'topics.*' => 'required|string|max:255',
        ]);

        $course = Course::findOrFail($id);

        return DB::transaction(function () use ($validated, $course) {
            $course->update([
                'course_name' => $validated['name'],
                'description' => $validated['description'],
                'duration' => $validated['duration'],
                'total_hours' => $validated['hours'],
                'level' => $validated['category'],
            ]);

            // Clear existing topics
            $course->topics()->delete();

            // Insert new topics
            foreach ($validated['topics'] as $index => $topicName) {
                CourseTopic::create([
                    'course_id' => $course->id,
                    'topic_name' => $topicName,
                    'topic_order' => $index + 1,
                ]);
            }

            return response()->json($course->load('topics'));
        });
    }
}
