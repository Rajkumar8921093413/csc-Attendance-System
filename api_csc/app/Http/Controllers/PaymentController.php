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
            'receipt_no' => 'nullable|string|max:60|unique:payments,receipt_no',
            'manual_bill_no' => 'nullable|string|max:100',
            'bill_notes' => 'nullable|string|max:1000',
            'issue_book_item_id' => 'nullable|integer|exists:pos_items,id',
            'issue_book_item_ids' => 'nullable|array',
            'issue_book_item_ids.*' => 'integer|exists:pos_items,id',
            'issue_book_remarks' => 'nullable|string|max:500',
        ]);

        /** @var array{0: \App\Models\Payment, 1: \Illuminate\Support\Collection} $txResult */
        $txResult = \Illuminate\Support\Facades\DB::transaction(function () use ($validated, $request) {
            $paymentData = collect($validated)->only([
                'fee_id',
                'amount',
                'payment_date',
                'payment_mode',
                'reference_no',
                'receipt_no',
                'manual_bill_no',
                'bill_notes',
            ])->toArray();

            $manualReceipt = trim((string) ($paymentData['receipt_no'] ?? ''));
            if ($manualReceipt !== '') {
                $paymentData['receipt_no'] = $manualReceipt;
            } else {
                $paymentData['receipt_no'] = $this->generateUniqueReceiptNo();
            }

            $paymentData['manual_bill_no'] = isset($paymentData['manual_bill_no']) && trim((string) $paymentData['manual_bill_no']) !== ''
                ? trim((string) $paymentData['manual_bill_no'])
                : null;
            $paymentData['bill_notes'] = isset($paymentData['bill_notes']) && trim((string) $paymentData['bill_notes']) !== ''
                ? trim((string) $paymentData['bill_notes'])
                : null;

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

            $bookIssues = collect();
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

            return [$payment, $bookIssues];
        });

        [$payment, $bookIssues] = $txResult;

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
            'receipt_no' => 'nullable|string|max:60|unique:payments,receipt_no,' . $id,
            'manual_bill_no' => 'nullable|string|max:100',
            'bill_notes' => 'nullable|string|max:1000',
        ]);

        /** @var \App\Models\Payment $payment */
        $payment = \Illuminate\Support\Facades\DB::transaction(function () use ($validated, $id) {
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

            if (array_key_exists('receipt_no', $validated)) {
                $trimmedReceipt = trim((string) ($validated['receipt_no'] ?? ''));
                $validated['receipt_no'] = $trimmedReceipt !== '' ? $trimmedReceipt : ($payment->receipt_no ?: $this->generateUniqueReceiptNo());
            }
            if (array_key_exists('manual_bill_no', $validated)) {
                $trimmedManual = trim((string) ($validated['manual_bill_no'] ?? ''));
                $validated['manual_bill_no'] = $trimmedManual !== '' ? $trimmedManual : null;
            }
            if (array_key_exists('bill_notes', $validated)) {
                $trimmedNotes = trim((string) ($validated['bill_notes'] ?? ''));
                $validated['bill_notes'] = $trimmedNotes !== '' ? $trimmedNotes : null;
            }

            // Update the payment record
            $payment->update($validated);

            return $payment;
        });

        return response()->json($payment, 200);
    }

    /**
     * Generate a unique sequential receipt number such as CSC-2026-0001.
     */
    private function generateUniqueReceiptNo(): string
    {
        $year = date('Y');
        $prefix = "CSC-{$year}-";

        $latest = \App\Models\Payment::where('receipt_no', 'like', $prefix . '%')
            ->orderByDesc('id')
            ->value('receipt_no');

        $nextSeq = 1;
        if ($latest && preg_match('/^CSC-\d{4}-(\d+)$/', $latest, $m)) {
            $nextSeq = ((int) $m[1]) + 1;
        } else {
            $nextSeq = \App\Models\Payment::whereYear('created_at', $year)->count() + 1;
        }

        do {
            $candidate = $prefix . str_pad((string) $nextSeq, 4, '0', STR_PAD_LEFT);
            $exists = \App\Models\Payment::where('receipt_no', $candidate)->exists();
            $nextSeq++;
        } while ($exists);

        return $candidate;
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
