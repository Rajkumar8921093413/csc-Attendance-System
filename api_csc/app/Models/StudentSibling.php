<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class StudentSibling extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id',
        'sibling_name',
        'relationship',
        'dob',
        'category',
        'school_company',
        'standard',
        'manager_name',
        'mobile',
    ];

    protected $casts = [
        'dob' => 'date',
    ];

    /**
     * Get the student associated with the sibling.
     */
    public function student()
    {
        return $this->belongsTo(Student::class);
    }
}
