<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class WhatsAppLog extends Model
{
    use HasFactory;

    protected $table = 'whatsapp_logs';

    protected $fillable = [
        'module',
        'reference_id',
        'reference_code',
        'recipient_name',
        'recipient_phone',
        'template_name',
        'category',
        'payload',
        'status',
        'provider_message_id',
        'provider_response',
        'webhook_status_payload',
        'error_message',
        'sent_by',
    ];

    protected $casts = [
        'payload' => 'array',
        'provider_response' => 'array',
        'webhook_status_payload' => 'array',
    ];
}
