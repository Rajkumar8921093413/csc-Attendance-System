<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class StudentCourseProgress extends Model
{
    use HasFactory;

    protected $table = 'student_course_progress';

    protected $fillable = [
        'student_id',
        'course_id',
        'batch_id',
        'status',
        'completed_by_staff_id',
        'completed_at',
    ];

    protected $casts = [
        'completed_at' => 'datetime',
    ];

    public function student()
    {
        return $this->belongsTo(Student::class);
    }

    public function course()
    {
        return $this->belongsTo(Course::class);
    }

    public function batch()
    {
        return $this->belongsTo(Batch::class);
    }

    public function completedByStaff()
    {
        return $this->belongsTo(Staff::class, 'completed_by_staff_id');
    }
}
