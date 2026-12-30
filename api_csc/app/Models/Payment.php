<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Payment extends Model
{
    use HasFactory;

    protected $fillable = [
        'fee_id',
        'receipt_no',
        'payment_date',
        'amount',
        'payment_mode',
        'reference_no',
        'manual_bill_no',
        'bill_notes',
    ];

    protected $casts = [
        'payment_date' => 'date',
        'amount' => 'decimal:2',
    ];

    /**
     * Generate a unique sequential receipt number such as CSC-2026-0001.
     */
    public static function generateUniqueReceiptNo(): string
    {
        $year = date('Y');
        $prefix = "CSC-{$year}-";

        $latest = self::where('receipt_no', 'like', $prefix . '%')
            ->orderByDesc('id')
            ->value('receipt_no');

        if ($latest && preg_match('/^CSC-\d{4}-(\d+)$/', $latest, $m)) {
            $nextSeq = ((int) $m[1]) + 1;
        } else {
            $nextSeq = self::whereYear('created_at', $year)->count() + 1;
        }

        do {
            $candidate = $prefix . str_pad((string) $nextSeq, 4, '0', STR_PAD_LEFT);
            $exists = self::where('receipt_no', $candidate)->exists();
            $nextSeq++;
        } while ($exists);

        return $candidate;
    }

    /**
     * Get the fee record associated with this payment.
     */
    public function fee()
    {
        return $this->belongsTo(Fee::class);
    }
}
