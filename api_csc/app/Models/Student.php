<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Student extends Model
{
    use HasFactory;

    protected $fillable = [
        'device_user_id',
        'fingerprint_template',
        'face_encoding',
        'student_code',
        'enrollment_no',
        'common_ent_no',
        'offer_id',
        'photo',
        'first_name',
        'last_name',
        'gender',
        'religion',
        'community',
        'aadhar_card_no',
        'dob',
        'email',
        'mobile',
        'category',
        'school_college_name',
        'standard',
        'company_name',
        'manager_name',
        'guardian_name',
        'guardian_occupation',
        'guardian_mobile',
        'father_name',
        'father_mobile',
        'temp_address',
        'perm_address',
        'remarks',
        'package_id',
        'status',
        'status_reason',
        'transfer_to',
        'certificate_status',
        'book_status',
        'book_issued_at',
    ];

    protected $casts = [
        'dob' => 'date',
        'book_issued_at' => 'datetime',
    ];

    /**
     * Combined full name helper without altering serialized JSON keys.
     */
    public function getFullNameAttribute(): string
    {
        return trim(($this->first_name ?? '') . ' ' . ($this->last_name ?? ''));
    }

    /**
     * Get the package of the student.
     */
    public function package()
    {
        return $this->belongsTo(Package::class);
    }

    /**
     * Get the offer applied to the student.
     */
    public function offer()
    {
        return $this->belongsTo(Offer::class);
    }

    /**
     * Get the documents for the student.
     */
    public function documents()
    {
        return $this->hasMany(StudentDocument::class);
    }

    /**
     * Get the siblings of the student.
     */
    public function siblings()
    {
        return $this->hasMany(StudentSibling::class);
    }

    /**
     * Get the attendance records of the student.
     */
    public function attendance()
    {
        return $this->hasMany(StudentAttendance::class);
    }

    /**
     * Get the fees records of the student.
     */
    public function fees()
    {
        return $this->hasMany(Fee::class);
    }

    /**
     * Get the batches associated with the student.
     */
    public function packages()
    {
        return $this->belongsToMany(Package::class, 'package_students');
    }

    /**
     * Get the batches the student is enrolled in.
     */
    public function batches()
    {
        return $this->belongsToMany(Batch::class, 'batch_students');
    }

    /**
     * Get the pre-admission lead associated with this student (if converted from lead).
     */
    public function lead()
    {
        return $this->hasOne(StudentLead::class, 'converted_student_id');
    }

    /**
     * Get the latest WhatsApp confirmation log for this student's admission.
     */
    public function latestAdmissionWhatsappLog()
    {
        return $this->hasOne(WhatsAppLog::class, 'reference_id')
            ->where('module', 'new_admission')
            ->latestOfMany();
    }

    /**
     * Get the POS book issue records for this student.
     */
    public function bookIssues()
    {
        return $this->hasMany(PosBookIssue::class, 'student_id')->orderByDesc('id');
    }

    /**
     * Per-course completion progress for this student.
     */
    public function courseProgress()
    {
        return $this->hasMany(StudentCourseProgress::class);
    }
}
