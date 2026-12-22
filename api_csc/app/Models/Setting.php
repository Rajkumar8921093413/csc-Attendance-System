<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Setting extends Model
{
    use HasFactory;

    protected $fillable = [
        'institute_name',
        'address',
        'phone',
        'email',
        'logo',
        'biometric_status',
        'face_ai_status',
        'unlocked_attendance_dates',
        'gemini_api_key',
        'gemini_model',
        'gemini_max_tokens',
        'gemini_temperature',
        'whatsapp_enabled',
        'whatsapp_api_url',
        'whatsapp_phone_number_id',
        'whatsapp_access_token',
        'whatsapp_sender_number',
        'whatsapp_header_logo_url',
        'whatsapp_auto_direct_enquiry',
        'whatsapp_auto_new_admission',
        'whatsapp_auto_birthday_wish',
    ];

    protected $casts = [
        'biometric_status' => 'boolean',
        'face_ai_status' => 'boolean',
        'unlocked_attendance_dates' => 'array',
        'whatsapp_enabled' => 'boolean',
        'whatsapp_auto_direct_enquiry' => 'boolean',
        'whatsapp_auto_new_admission' => 'boolean',
        'whatsapp_auto_birthday_wish' => 'boolean',
    ];
}
