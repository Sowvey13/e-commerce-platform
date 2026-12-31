<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $maxPriceRule = $this->filled('price') ? '|lte:price' : '';

        return [
            'category_id'    => 'sometimes|required|integer|exists:categories,id',
            'name'           => 'sometimes|required|string|max:255',
            'description'    => 'nullable|sometimes|string',
            'price'          => 'sometimes|required|numeric|min:0',
            'discount_price' => 'nullable|sometimes|numeric|min:0' . $maxPriceRule,
            'stock'          => 'sometimes|required|integer|min:0',
            'status'         => ['nullable', 'sometimes', 'string', Rule::in(['draft', 'active', 'inactive'])],
            'is_active'      => 'sometimes|boolean',
            'is_featured'    => 'nullable|sometimes|boolean',
            'featured_order' => 'nullable|sometimes|integer|min:0',
            'image'          => 'nullable|sometimes|image|mimes:jpg,jpeg,png,webp|max:4096',
            'variants'       => 'nullable|sometimes|array|min:1',
            'variants.*.name'       => 'required_with:variants|string|max:255',
            'variants.*.sku'        => 'nullable|string|max:100',
            'variants.*.options'    => 'nullable|array',
            'variants.*.price'      => 'nullable|numeric|min:0',
            'variants.*.stock'      => 'nullable|integer|min:0',
            'variants.*.is_default' => 'nullable|boolean',
            'variants.*.is_active'  => 'nullable|boolean',
            'image_url'      => ['nullable', 'string', 'max:500'],
            'images'         => ['nullable', 'array'],
            'images.*'       => ['string', 'max:500'],
        ];
    }
}