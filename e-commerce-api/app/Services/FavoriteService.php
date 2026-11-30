<?php

namespace App\Services;

use App\Models\Favorite;
use App\Models\Product;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;

class FavoriteService
{
    public function __construct(
        private readonly CartService $cartService
    ) {}

    public function listForUser(int $userId): Collection
    {
        return Favorite::with(['product.category', 'product.variants'])
            ->where('user_id', $userId)
            ->latest()
            ->get();
    }

    public function add(int $userId, int $productId): Favorite
    {
        $product = Product::find($productId);

        if (!$product) {
            throw new ModelNotFoundException('Ürün bulunamadı.');
        }

        return Favorite::firstOrCreate([
            'user_id'    => $userId,
            'product_id' => $product->id,
        ])->load(['product.category', 'product.variants']);
    }

    public function remove(int $userId, int|string $productId): void
    {
        $deleted = Favorite::where('user_id', $userId)
            ->where('product_id', $productId)
            ->delete();

        if ($deleted === 0) {
            throw new ModelNotFoundException('Favorilerde böyle bir ürün bulunamadı.');
        }
    }

    public function moveToCart(Request $request, int $userId, int|string $productId, int $quantity = 1, ?int $variantId = null): array
    {
        $favorite = Favorite::where('user_id', $userId)
            ->where('product_id', $productId)
            ->first();

        if (!$favorite) {
            throw new ModelNotFoundException('Favorilerde böyle bir ürün bulunamadı.');
        }

        return $this->cartService->addItem(
            $request,
            (int) $productId,
            $quantity,
            $variantId
        );
    }
}