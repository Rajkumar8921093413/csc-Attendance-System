<?php

namespace App\Http\Controllers;

use App\Models\Package;
use Illuminate\Http\Request;

class PackageStudentController extends Controller
{
    /**
     * Display a listing of students enrolled in the specified package.
     * Crucially, we eager load their 'batches' so the frontend can check for time collisions.
     */
    public function index(int|string $packageId)
    {
        $package = Package::findOrFail($packageId);
        
        $students = $package->students()->with('batches')->get();
        
        return response()->json($students);
    }
}
