<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PosPurchase extends Model
{
    use HasFactory;

    protected $table = 'pos_purchases';

    protected $fillable = [
        'purchase_no',
        'purchase_date',
        'supplier_name',
        'invoice_no',
        'payment_mode',
        'payment_status',
        'total_amount',
        'total_quantity',
        'notes',
        'expense_id',
        'created_by',
    ];

    protected $casts = [
        'purchase_date' => 'date:Y-m-d',
        'total_amount' => 'decimal:2',
        'total_quantity' => 'integer',
    ];

    public function items()
    {
        return $this->hasMany(PosPurchaseItem::class, 'purchase_id');
    }

    public function expense()
    {
        return $this->belongsTo(Expense::class);
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
