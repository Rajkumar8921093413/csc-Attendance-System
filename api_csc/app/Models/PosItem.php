<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PosItem extends Model
{
    use HasFactory;

    protected $table = 'pos_items';

    protected $fillable = [
        'item_code',
        'name',
        'category',
        'package_id',
        'course_id',
        'unit',
        'default_unit_cost',
        'current_stock',
        'low_stock_threshold',
        'default_supplier',
        'status',
        'notes',
    ];

    protected $casts = [
        'default_unit_cost' => 'decimal:2',
        'current_stock' => 'integer',
        'low_stock_threshold' => 'integer',
    ];

    protected $appends = ['is_low_stock'];

    public function getIsLowStockAttribute(): bool
    {
        return (int) $this->current_stock <= (int) $this->low_stock_threshold;
    }

    public function package()
    {
        return $this->belongsTo(Package::class);
    }

    public function course()
    {
        return $this->belongsTo(Course::class);
    }

    public function packages()
    {
        return $this->belongsToMany(Package::class, 'pos_item_package')->withTimestamps();
    }

    public function courses()
    {
        return $this->belongsToMany(Course::class, 'pos_item_course')->withTimestamps();
    }

    public function stockMovements()
    {
        return $this->hasMany(PosStockMovement::class, 'pos_item_id')->orderByDesc('id');
    }

    public function purchaseItems()
    {
        return $this->hasMany(PosPurchaseItem::class, 'pos_item_id');
    }

    public function bookIssues()
    {
        return $this->hasMany(PosBookIssue::class, 'pos_item_id');
    }
}
