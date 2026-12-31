<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Laravel\Sanctum\PersonalAccessToken;

class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $this->resolveRequestUser($request);
        $role = strtolower((string) ($user?->role ?? ''));
        $canViewStock = in_array($role, ['admin', 'editor'], true);

        $variants = $this->relationLoaded('variants') ? $this->variants : collect();
        $totalStock = $variants->isNotEmpty()
            ? (int) $variants->sum(fn ($variant) => (int) ($variant->stock ?? 0))
            : (int) $this->stock;

        $mappedVariants = $this->whenLoaded('variants', function () use ($variants, $canViewStock) {
            return $variants->map(function ($variant) use ($canViewStock) {
                $data = $variant->toArray();
                $variantStock = (int) ($variant->stock ?? 0);
                if (! $canViewStock) {
                    unset($data['stock']);
                    $data['in_stock'] = $variantStock > 0;
                }
                return $data;
            })->values();
        });

        return [
            'id'             => $this->id,
            'category_id'    => $this->category_id,
            'name'           => $this->name,
            'slug'           => $this->slug,
            'description'    => $this->description,
            'price'          => (float) $this->price,
            'discount_price' => isset($this->discount_price) ? (float) $this->discount_price : null,
            'in_stock'       => $totalStock > 0,
            'stock'          => $canViewStock ? $totalStock : null,
            'images'         => is_array($this->images) ? $this->images : [],
            'is_active'      => isset($this->is_active) ? (bool) $this->is_active : true,
            'is_featured'    => (bool) ($this->is_featured ?? false),
            'featured_order' => isset($this->featured_order) ? (int) $this->featured_order : null,
            'category'       => new CategoryResource($this->whenLoaded('category')),
            'variants'       => $mappedVariants,
            'created_at'     => $this->created_at?->toISOString(),
        ];
    }

    private function resolveRequestUser(Request $request): mixed
    {
        $user = $request->user() ?? auth('sanctum')->user();
        if ($user) {
            return $user;
        }

        $bearer = $request->bearerToken();
        if (! is_string($bearer) || trim($bearer) === '') {
            return null;
        }

        return PersonalAccessToken::findToken($bearer)?->tokenable;
    }
}