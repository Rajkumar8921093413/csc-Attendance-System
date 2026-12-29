<?php

namespace App\Http\Controllers;

use App\Models\Package;
use Illuminate\Http\Request;

class PackageController extends Controller
{
    /**
     * Display a listing of packages with their bundled courses.
     */
    public function list(Request $request)
    {
        $query = Package::select('id', 'package_name', 'final_amount', 'status')
            ->whereRaw("LOWER(COALESCE(status, 'active')) = 'active'");
        if ($request->has('search')) {
            $query->where('package_name', 'like', '%' . $request->input('search') . '%');
        }
        $packages = $query->with('courses:id,course_name')
            ->orderBy('package_name', 'asc')
            ->limit(2000)
            ->get();
        return response()->json($packages);
    }

    public function index(Request $request)
    {
        $query = Package::with('courses')->orderBy('id', 'desc');
        
        if ($request->has('search')) {
            $search = $request->input('search');
            $query->where('package_name', 'like', "%{$search}%");
        }

        $packages = $query->paginate(15);
        $response = $packages->toArray();
        $response['stats'] = [
            'total' => Package::count(),
            'active' => Package::where('status', 'active')->count(),
            'inactive' => Package::where('status', 'inactive')->count(),
        ];
        
        return response()->json($response);
    }

    /**
     * Store a newly created package in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'package_name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'original_amount' => 'required|numeric|min:0',
            'discount_amount' => 'required|numeric|min:0',
            'gst_percentage' => 'nullable|numeric|min:0|max:100',
            'final_amount' => 'required|numeric|min:0',
            'duration_hours' => 'required|integer|min:1',
            'daily_hours' => 'required|numeric|min:0.5',
            'status' => 'required|string|in:active,inactive',
            'course_ids' => 'nullable|array',
            'course_ids.*' => 'exists:courses,id'
        ]);

        $package = Package::create([
            'package_name' => $validated['package_name'],
            'description' => $validated['description'] ?? null,
            'original_amount' => $validated['original_amount'],
            'discount_amount' => $validated['discount_amount'],
            'gst_percentage' => $validated['gst_percentage'] ?? 0,
            'final_amount' => $validated['final_amount'],
            'duration_hours' => $validated['duration_hours'],
            'daily_hours' => $validated['daily_hours'],
            'status' => $validated['status'] ?? 'active'
        ]);

        if (!empty($validated['course_ids'])) {
            $package->courses()->sync($validated['course_ids']);
        }

        return response()->json($package->load('courses'), 201);
    }

    /**
     * Display the specified package.
     */
    public function show(int|string $id)
    {
        $package = Package::with('courses')->findOrFail($id);
        return response()->json($package);
    }

    /**
     * Update the specified package in storage.
     */
    public function update(Request $request, int|string $id)
    {
        $package = Package::findOrFail($id);

        $validated = $request->validate([
            'package_name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'original_amount' => 'required|numeric|min:0',
            'discount_amount' => 'required|numeric|min:0',
            'gst_percentage' => 'nullable|numeric|min:0|max:100',
            'final_amount' => 'required|numeric|min:0',
            'duration_hours' => 'required|integer|min:1',
            'daily_hours' => 'required|numeric|min:0.5',
            'status' => 'required|string|in:active,inactive',
            'course_ids' => 'nullable|array',
            'course_ids.*' => 'exists:courses,id'
        ]);

        $package->update([
            'package_name' => $validated['package_name'],
            'description' => $validated['description'] ?? null,
            'original_amount' => $validated['original_amount'],
            'discount_amount' => $validated['discount_amount'],
            'gst_percentage' => $validated['gst_percentage'] ?? 0,
            'final_amount' => $validated['final_amount'],
            'duration_hours' => $validated['duration_hours'],
            'daily_hours' => $validated['daily_hours'],
            'status' => $validated['status']
        ]);

        if (isset($validated['course_ids'])) {
            $package->courses()->sync($validated['course_ids']);
        } else {
            $package->courses()->sync([]);
        }

        return response()->json($package->load('courses'));
    }
}
