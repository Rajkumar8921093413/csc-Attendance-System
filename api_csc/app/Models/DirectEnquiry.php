<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DirectEnquiry extends Model
{
    use HasFactory;

    protected $table = 'direct_enquiries';

    protected $fillable = [
        'enquiry_code',
        'enquiry_date',
        'name',
        'dob',
        'gender',
        'mobile',
        'alternate_mobile',
        'email',
        'father_guardian_name',
        'father_guardian_mobile',
        'address',
        'pincode',
        'area_city',
        'category',
        'qualification_institution',
        'standard_course',
        'interested_course',
        'interested_package_id',
        'preferred_timing',
        'enquiry_source',
        'referred_by',
        'handled_by',
        'lead_status',
        'next_follow_up_date',
        'notes',
        'converted_student_id',
        'converted_at',
    ];

    protected $casts = [
        'enquiry_date' => 'date:Y-m-d',
        'dob' => 'date:Y-m-d',
        'next_follow_up_date' => 'date:Y-m-d',
        'converted_at' => 'datetime',
    ];

    public function convertedStudent()
    {
        return $this->belongsTo(Student::class, 'converted_student_id');
    }

    public function interestedPackage()
    {
        return $this->belongsTo(Package::class, 'interested_package_id');
    }

    public function latestWhatsappLog()
    {
        return $this->hasOne(WhatsAppLog::class, 'reference_id')
            ->where('module', 'direct_enquiry')
            ->latestOfMany();
    }

    /**
     * Generate a sequential unique enquiry code like DEQ-0001.
     */
    public static function generateEnquiryCode(): string
    {
        $latest = self::orderByDesc('id')->first();
        $nextNum = $latest ? ($latest->id + 1) : 1;

        if ($latest && preg_match('/(\d+)$/', (string) $latest->enquiry_code, $m)) {
            $nextNum = max($nextNum, ((int) $m[1]) + 1);
        }

        do {
            $code = 'DEQ-' . str_pad((string) $nextNum, 4, '0', STR_PAD_LEFT);
            $nextNum++;
        } while (self::where('enquiry_code', $code)->exists());

        return $code;
    }
}
