<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Fee extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id',
        'package_id',
        'total_amount',
        'discount',
        'final_amount',
        'paid_amount',
        'pending_amount',
        'payment_status',
    ];

    protected $casts = [
        'total_amount' => 'decimal:2',
        'discount' => 'decimal:2',
        'final_amount' => 'decimal:2',
        'paid_amount' => 'decimal:2',
        'pending_amount' => 'decimal:2',
    ];

    /**
     * Get the student associated with the fee.
     */
    public function student()
    {
        return $this->belongsTo(Student::class);
    }

    /**
     * Get the package associated with the fee.
     */
    public function package()
    {
        return $this->belongsTo(Package::class);
    }

    /**
     * Get the payments associated with the fee record.
     */
    public function payments()
    {
        return $this->hasMany(Payment::class);
    }
}
