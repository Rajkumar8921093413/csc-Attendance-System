<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CourseTopic extends Model
{
    use HasFactory;

    protected $fillable = [
        'course_id',
        'topic_name',
        'topic_order',
    ];

    /**
     * Get the course associated with the topic.
     */
    public function course()
    {
        return $this->belongsTo(Course::class);
    }
}
