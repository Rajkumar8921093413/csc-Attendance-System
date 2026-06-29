<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Batch extends Model
{
    use HasFactory;

    protected $fillable = [
        'batch_name',
        'package_id',
        'trainer_id',
        'room_name',
        'start_date',
        'end_date',
        'start_time',
        'end_time',
        'max_students',
        'status',
    ];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
    ];

    /**
     * Get the package associated with the batch.
     */
    public function package()
    {
        return $this->belongsTo(Package::class);
    }

    /**
     * Get the trainer (staff) for this batch.
     */
    public function trainer()
    {
        return $this->belongsTo(Staff::class, 'trainer_id');
    }

    /**
     * Get the students enrolled in this batch.
     */
    public function students()
    {
        return $this->belongsToMany(Student::class, 'batch_students');
    }

    /**
     * Get the attendance records for students in this batch.
     */
    public function studentAttendance()
    {
        return $this->hasMany(StudentAttendance::class);
    }
}
