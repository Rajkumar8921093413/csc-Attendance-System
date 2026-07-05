<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BiometricSession extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id',
        'session_date',
        'check_in',
        'check_out',
        'status',
    ];

    protected $casts = [
        'session_date' => 'date',
        'check_in' => 'datetime',
        'check_out' => 'datetime',
    ];

    public function student()
    {
        return $this->belongsTo(Student::class);
    }
}
