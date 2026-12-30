<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Staff extends Model
{
    use HasFactory;

    // Explicitly define the table name because pluralized form might be different (staffs vs staff)
    protected $table = 'staff';

    protected $fillable = [
        'user_id',
        'staff_code',
        'photo',
        'name',
        'gender',
        'dob',
        'department',
        'designation',
        'qualification',
        'experience',
        'mobile',
        'email',
        'salary',
        'joining_date',
        'address',
        'emergency_contact',
        'status',
        'shift_time_from',
        'shift_time_to',
    ];

    protected $casts = [
        'dob' => 'date',
        'joining_date' => 'date',
        'salary' => 'decimal:2',
    ];

    /**
     * Get the batches trained by this staff member.
     */
    public function batches()
    {
        return $this->hasMany(Batch::class, 'trainer_id');
    }

    /**
     * Get the attendance records of this staff member.
     */
    public function attendance()
    {
        return $this->hasMany(StaffAttendance::class);
    }

    /**
     * Get the user associated with this staff member.
     */
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Courses this staff member is eligible to teach.
     */
    public function courses()
    {
        return $this->belongsToMany(Course::class, 'staff_courses')->withTimestamps();
    }
}
