<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class StudentAttendance extends Model
{
    use HasFactory;

    // Explicitly define table name
    protected $table = 'student_attendance';

    protected $fillable = [
        'student_id',
        'batch_id',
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
     * Get the student associated with the attendance.
     */
    public function student()
    {
        return $this->belongsTo(Student::class);
    }

    /**
     * Get the batch associated with the attendance.
     */
    public function batch()
    {
        return $this->belongsTo(Batch::class);
    }
}
