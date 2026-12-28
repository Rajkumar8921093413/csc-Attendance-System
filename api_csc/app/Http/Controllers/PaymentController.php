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
            'issue_book_item_id' => 'nullable|integer|exists:pos_items,id',
            'issue_book_item_ids' => 'nullable|array',
            'issue_book_item_ids.*' => 'integer|exists:pos_items,id',
            'issue_book_remarks' => 'nullable|string|max:500',
        ]);

        $payment = null;
        $bookIssues = collect();

        \Illuminate\Support\Facades\DB::transaction(function () use ($validated, $request, &$payment, &$bookIssues) {
            $paymentData = collect($validated)->only(['fee_id', 'amount', 'payment_date', 'payment_mode', 'reference_no'])->toArray();
            $payment = \App\Models\Payment::create($paymentData);

            $fee = \App\Models\Fee::lockForUpdate()->findOrFail($validated['fee_id']);
            $fee->paid_amount += $validated['amount'];
            $fee->pending_amount = $fee->final_amount - $fee->paid_amount;

            if ($fee->pending_amount <= 0) {
                $fee->payment_status = 'Paid';
            } else {
                $fee->payment_status = 'Partial';
            }
            $fee->save();

            $bookIdsToIssue = $validated['issue_book_item_ids'] ?? [];
            if (!empty($validated['issue_book_item_id'])) {
                $bookIdsToIssue[] = (int) $validated['issue_book_item_id'];
            }
            $bookIdsToIssue = array_values(array_unique(array_filter(array_map('intval', $bookIdsToIssue), fn ($id) => $id > 0)));

            if (!empty($bookIdsToIssue) && ($fee->pending_amount <= 0 || in_array($fee->payment_status, ['Paid', 'Completed'], true))) {
                $bookIssues = PosController::performStudentBookIssuesBatch(
                    studentId: (int) $fee->student_id,
                    posItemIds: $bookIdsToIssue,
                    feeId: (int) $fee->id,
                    quantity: 1,
                    issuedDate: $validated['payment_date'],
                    remarks: $validated['issue_book_remarks'] ?? 'Issued on full fee completion',
                    issuedBy: $request->user()?->id,
                    skipDuplicates: true
                );
            }
        });

        $payload = $payment->toArray();
        if ($bookIssues->isNotEmpty()) {
            $bookIssues->load('item');
            $payload['book_issue'] = $bookIssues->first();
            $payload['book_issues'] = $bookIssues;
        }

        return response()->json($payload, 201);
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
