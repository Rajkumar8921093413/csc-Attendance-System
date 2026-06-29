<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Offer extends Model
{
    use HasFactory;

    protected $fillable = [
        'offer_name',
        'from_date',
        'to_date',
        'discount_percentage',
        'status',
        'is_merit_based',
        'merit_brackets',
    ];

    protected $casts = [
        'is_merit_based' => 'boolean',
        'merit_brackets' => 'array',
    ];
}
