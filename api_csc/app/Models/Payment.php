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
     * Get the fee record associated with this payment.
     */
    public function fee()
    {
        return $this->belongsTo(Fee::class);
    }
}
