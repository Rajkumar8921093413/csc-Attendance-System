<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class StaffAttendance extends Model
{
    use HasFactory;

    // Explicitly define table name
    protected $table = 'staff_attendance';

    protected $fillable = [
        'staff_id',
        'attendance_date',
        'check_in',
        'check_out',
        'method',
        'status',
    ];

    protected $casts = [
        'attendance_date' => 'date',
    ];

    /**
     * Get the staff member associated with the attendance record.
     */
    public function staff()
    {
        return $this->belongsTo(Staff::class);
    }
}
