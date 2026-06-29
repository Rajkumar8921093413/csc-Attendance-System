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
    ];

    protected $casts = [
        'biometric_status' => 'boolean',
        'face_ai_status' => 'boolean',
    ];
}
