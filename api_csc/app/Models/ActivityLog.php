<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ActivityLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'module_name',
        'action',
        'ip_address',
    ];

    /**
     * Get the user associated with the activity log entry.
     */
    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
