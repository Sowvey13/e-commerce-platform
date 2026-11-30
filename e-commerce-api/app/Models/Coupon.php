<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Coupon extends Model
{
    use HasFactory;

    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'value'            => 'decimal:2',
            'min_order_amount' => 'decimal:2',
            'max_uses'         => 'integer',
            'used_count'       => 'integer',
            'expires_at'       => 'datetime',
            'is_active'        => 'boolean',
        ];
    }
}