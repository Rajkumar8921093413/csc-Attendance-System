<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Course extends Model
{
    use HasFactory;

    protected $fillable = [
        'course_name',
        'description',
        'duration',
        'total_hours',
        'level',
        'status',
    ];

    /**
     * Get the topics for the course.
     */
    public function topics()
    {
        return $this->hasMany(CourseTopic::class);
    }

    /**
     * Get the packages associated with the course.
     */
    public function packages()
    {
        return $this->belongsToMany(Package::class, 'package_courses');
    }

    /**
     * Get the batches associated with the course.
     */
    public function batches()
    {
        return $this->hasMany(Batch::class);
    }

    /**
     * Get POS inventory items mapped to this course.
     */
    public function posItems()
    {
        return $this->belongsToMany(PosItem::class, 'pos_item_course')->withTimestamps();
    }

    /**
     * Staff members eligible to teach this course.
     */
    public function trainers()
    {
        return $this->belongsToMany(Staff::class, 'staff_courses')->withTimestamps();
    }
}
