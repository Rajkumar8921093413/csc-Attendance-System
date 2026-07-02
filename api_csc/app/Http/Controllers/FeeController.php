<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class FeeController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $fees = \App\Models\Fee::with(['student', 'package', 'student.batches'])->orderBy('created_at', 'desc')->get();
        return response()->json($fees);
    }

    public function show(string $id)
    {
        $fee = \App\Models\Fee::with(['student', 'package'])->findOrFail($id);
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
