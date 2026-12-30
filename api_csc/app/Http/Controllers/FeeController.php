<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class FeeController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = \App\Models\Fee::with(['student.bookIssues.item', 'student.fees', 'package', 'student.batches', 'payments'])->orderBy('created_at', 'desc');
        
        if ($request->has('search')) {
            $search = $request->input('search');
            $query->whereHas('student', function ($q) use ($search) {
                $q->where('first_name', 'like', "%{$search}%")
                  ->orWhere('last_name', 'like', "%{$search}%")
                  ->orWhere('enrollment_no', 'like', "%{$search}%");
            });
        }

        $fees = $query->paginate(15);
        PosController::attachBookSummariesToStudents($fees->getCollection()->pluck('student')->filter());
        return response()->json($fees);
    }

    public function show(string $id)
    {
        $fee = \App\Models\Fee::with(['student.bookIssues.item', 'student.fees', 'package', 'payments'])->findOrFail($id);
        if ($fee->student) {
            PosController::attachBookSummariesToStudents([$fee->student]);
        }
        return response()->json($fee);
    }

    public function update(Request $request, string $id)
    {
        $validated = $request->validate([
            'discount' => 'numeric|min:0',
        ]);

        $fee = \App\Models\Fee::findOrFail($id);
        
        if ($request->has('discount')) {
            $fee->discount = $validated['discount'];
            $fee->final_amount = $fee->total_amount - $fee->discount;
            $fee->pending_amount = $fee->final_amount - $fee->paid_amount;
            
            if ($fee->pending_amount <= 0 && $fee->paid_amount > 0) {
                $fee->payment_status = 'Paid';
            } elseif ($fee->paid_amount > 0) {
                $fee->payment_status = 'Partial';
            } else {
                $fee->payment_status = 'Pending';
            }
            $fee->save();
        }

        return response()->json($fee);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        //
    }
}
