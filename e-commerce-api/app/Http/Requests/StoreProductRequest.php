<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'category_id'    => 'required|integer|exists:categories,id',
            'name'           => 'required|string|max:255',
            'description'    => 'nullable|string',
            'price'          => 'required|numeric|min:0',
            'discount_price' => 'nullable|numeric|min:0|lte:price',
            'stock'          => 'required|integer|min:0',
            'status'         => ['nullable', 'string', Rule::in(['draft', 'active', 'inactive'])],
            'is_active'      => 'nullable|boolean',
            'is_featured'    => 'nullable|boolean',
            'featured_order' => 'nullable|integer|min:0',
            'image'          => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
            'variants'       => 'nullable|array|min:1',
            'variants.*.name'       => 'required_with:variants|string|max:255',
            'variants.*.sku'        => 'nullable|string|max:100',
            'variants.*.options'    => 'nullable|array',
            'variants.*.price'      => 'nullable|numeric|min:0',
            'variants.*.stock'      => 'nullable|integer|min:0',
            'variants.*.is_default' => 'nullable|boolean',
            'variants.*.is_active'  => 'nullable|boolean',
        ];
    }
}