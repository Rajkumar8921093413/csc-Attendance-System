<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PosPurchaseItem extends Model
{
    use HasFactory;

    protected $table = 'pos_purchase_items';

    protected $fillable = [
        'purchase_id',
        'pos_item_id',
        'quantity',
        'unit_cost',
        'line_total',
    ];

    protected $casts = [
        'quantity' => 'integer',
        'unit_cost' => 'decimal:2',
        'line_total' => 'decimal:2',
    ];

    public function purchase()
    {
        return $this->belongsTo(PosPurchase::class, 'purchase_id');
    }

    public function item()
    {
        return $this->belongsTo(PosItem::class, 'pos_item_id');
    }
}
