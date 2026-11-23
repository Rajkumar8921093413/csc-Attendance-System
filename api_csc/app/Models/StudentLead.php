<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class StudentLead extends Model
{
    use HasFactory;

    protected $table = 'student_leads';

    protected $fillable = [
        'name',
        'dob',
        'gender',
        'school_name',
        'standard',
        'section',
        'father_guardian_name',
        'father_guardian_mobile',
        'residential_address',
        'pincode',
        'student_mobile_number',
        'instagram_id',
        'lead_status',
        'notes',
        'converted_student_id',
        'converted_at',
    ];

    protected $casts = [
        'dob' => 'date',
        'converted_at' => 'datetime',
    ];

    /**
     * Get the siblings of the student lead.
     */
    public function siblings()
    {
        return $this->hasMany(StudentLeadSibling::class, 'student_lead_id');
    }

    /**
     * Get the student record if converted to admission.
     */
    public function convertedStudent()
    {
        return $this->belongsTo(Student::class, 'converted_student_id');
    }
}
