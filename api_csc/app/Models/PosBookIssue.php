<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PosBookIssue extends Model
{
    use HasFactory;

    protected $table = 'pos_book_issues';

    protected $fillable = [
        'student_id',
        'fee_id',
        'pos_item_id',
        'quantity',
        'issued_date',
        'status',
        'remarks',
        'issued_by',
        'returned_at',
    ];

    protected $casts = [
        'quantity' => 'integer',
        'issued_date' => 'date:Y-m-d',
        'returned_at' => 'datetime',
    ];

    public function student()
    {
        return $this->belongsTo(Student::class);
    }

    public function fee()
    {
        return $this->belongsTo(Fee::class);
    }

    public function item()
    {
        return $this->belongsTo(PosItem::class, 'pos_item_id');
    }

    public function issuer()
    {
        return $this->belongsTo(User::class, 'issued_by');
    }
}
