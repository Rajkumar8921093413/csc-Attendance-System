<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PosServiceRecord extends Model
{
    use HasFactory;

    protected $table = 'pos_service_records';

    protected $fillable = [
        'service_code',
        'asset_name',
        'asset_category',
        'asset_tag',
        'issue_description',
        'vendor_name',
        'vendor_phone',
        'sent_out_date',
        'expected_return_date',
        'returned_date',
        'status',
        'service_cost',
        'payment_status',
        'work_done_notes',
        'expense_id',
        'handled_by',
    ];

    protected $casts = [
        'sent_out_date' => 'date:Y-m-d',
        'expected_return_date' => 'date:Y-m-d',
        'returned_date' => 'date:Y-m-d',
        'service_cost' => 'decimal:2',
    ];

    public function logs()
    {
        return $this->hasMany(PosServiceLog::class, 'service_record_id')->orderByDesc('id');
    }

    public function expense()
    {
        return $this->belongsTo(Expense::class);
    }

    public function handler()
    {
        return $this->belongsTo(User::class, 'handled_by');
    }
}
