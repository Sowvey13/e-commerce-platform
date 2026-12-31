<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StorefrontSection extends Model
{
    protected $fillable = [
        'section_key',
        'title',
        'limit',
        'is_active',
        'sort_order',
        'excluded_product_ids',
    ];

    protected $casts = [
        'limit' => 'integer',
        'is_active' => 'boolean',
        'sort_order' => 'integer',
        'excluded_product_ids' => 'array',
    ];
}