<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PosServiceLog extends Model
{
    use HasFactory;

    protected $table = 'pos_service_logs';

    protected $fillable = [
        'service_record_id',
        'status',
        'remarks',
        'cost_delta',
        'logged_by',
    ];

    protected $casts = [
        'cost_delta' => 'decimal:2',
    ];

    public function serviceRecord()
    {
        return $this->belongsTo(PosServiceRecord::class, 'service_record_id');
    }

    public function logger()
    {
        return $this->belongsTo(User::class, 'logged_by');
    }
}
