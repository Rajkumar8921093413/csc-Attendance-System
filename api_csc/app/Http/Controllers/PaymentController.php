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
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $validated = $request->validate([
            'amount' => 'required|numeric|min:1',
            'payment_date' => 'required|date',
            'payment_mode' => 'required|string',
            'reference_no' => 'nullable|string',
        ]);

        \Illuminate\Support\Facades\DB::transaction(function () use ($validated, $id, &$payment) {
            $payment = \App\Models\Payment::findOrFail($id);
            $fee = \App\Models\Fee::lockForUpdate()->findOrFail($payment->fee_id);

            // Calculate the difference
            $difference = $validated['amount'] - $payment->amount;

            $fee->paid_amount += $difference;
            $fee->pending_amount = $fee->final_amount - $fee->paid_amount;
            
            if ($fee->pending_amount <= 0) {
                $fee->payment_status = 'Paid';
            } elseif ($fee->pending_amount == $fee->final_amount) {
                $fee->payment_status = 'Pending';
            } else {
                $fee->payment_status = 'Partial';
            }
            $fee->save();

            // Update the payment record
            $payment->update($validated);
        });

        return response()->json($payment, 200);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        \Illuminate\Support\Facades\DB::transaction(function () use ($id) {
            $payment = \App\Models\Payment::findOrFail($id);
            $fee = \App\Models\Fee::lockForUpdate()->findOrFail($payment->fee_id);

            // Reverse the payment amount
            $fee->paid_amount -= $payment->amount;
            $fee->pending_amount = $fee->final_amount - $fee->paid_amount;
            
            if ($fee->pending_amount <= 0) {
                $fee->payment_status = 'Paid';
            } elseif ($fee->pending_amount == $fee->final_amount) {
                $fee->payment_status = 'Pending';
            } else {
                $fee->payment_status = 'Partial';
            }
            $fee->save();

            // Delete the payment
            $payment->delete();
        });

        return response()->json(null, 204);
    }
}
