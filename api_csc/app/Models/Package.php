<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Package extends Model
{
    use HasFactory;

    protected $fillable = [
        'package_name',
        'description',
        'original_amount',
        'discount_amount',
        'gst_percentage',
        'final_amount',
        'duration_hours',
        'daily_hours',
        'status',
    ];

    protected $casts = [
        'original_amount' => 'decimal:2',
        'discount_amount' => 'decimal:2',
        'final_amount' => 'decimal:2',
        'daily_hours' => 'decimal:1',
    ];

    /**
     * Get the courses associated with the package.
     */
    public function courses()
    {
        return $this->belongsToMany(Course::class, 'package_courses');
    }

    /**
     * Get the students associated with the package.
     */
    public function students()
    {
        return $this->hasMany(Student::class);
    }

    /**
     * Get the fees associated with the package.
     */
    public function fees()
    {
        return $this->hasMany(Fee::class);
    }

    /**
     * Get POS inventory items directly mapped to this package.
     */
    public function posItems()
    {
        return $this->belongsToMany(PosItem::class, 'pos_item_package')->withTimestamps();
    }

    /**
     * Resolve all active Course Books required for this package (direct + via its courses).
     */
    public function requiredBooks()
    {
        return \App\Http\Controllers\PosController::getPackageRequiredBooks($this->id);
    }
}
