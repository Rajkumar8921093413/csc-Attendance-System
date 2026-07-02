<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class PaymentController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = \App\Models\Payment::query();
        if ($request->has('fee_id')) {
            $query->where('fee_id', $request->fee_id);
        }
        return response()->json($query->orderBy('payment_date', 'desc')->get());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'fee_id' => 'required|exists:fees,id',
            'amount' => 'required|numeric|min:1',
            'payment_date' => 'required|date',
            'payment_mode' => 'required|string',
            'reference_no' => 'nullable|string',
        ]);

        \Illuminate\Support\Facades\DB::transaction(function () use ($validated, &$payment) {
            $payment = \App\Models\Payment::create($validated);

            $fee = \App\Models\Fee::lockForUpdate()->findOrFail($validated['fee_id']);
            $fee->paid_amount += $validated['amount'];
            $fee->pending_amount = $fee->final_amount - $fee->paid_amount;
            
            if ($fee->pending_amount <= 0) {
                $fee->payment_status = 'Paid';
            } else {
                $fee->payment_status = 'Partial';
            }
            $fee->save();
        });

        return response()->json($payment, 201);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        //
    }
}
