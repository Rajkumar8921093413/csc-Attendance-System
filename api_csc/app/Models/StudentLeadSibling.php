<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class StudentLeadSibling extends Model
{
    use HasFactory;

    protected $table = 'student_lead_siblings';

    protected $fillable = [
        'student_lead_id',
        'sibling_name',
        'age',
        'sex',
        'education_details',
    ];

    /**
     * Get the parent student lead.
     */
    public function lead()
    {
        return $this->belongsTo(StudentLead::class, 'student_lead_id');
    }
}
