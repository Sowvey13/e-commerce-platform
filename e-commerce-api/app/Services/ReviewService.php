<?php

namespace App\Services;

use App\Models\Product;
use App\Models\ProductReview;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\DB;

class ReviewService
{
    public function listByProduct(int|string $productId, int $perPage = 10): array
    {
        $product = Product::find($productId);

        if (!$product) {
            throw new ModelNotFoundException('Ürün bulunamadı.');
        }

        $safePerPage = max(1, min(100, $perPage));

        $paginator = ProductReview::with('user:id,name')
            ->where('product_id', $product->id)
            ->latest()
            ->paginate($safePerPage);

        $stats = ProductReview::where('product_id', $product->id)
            ->selectRaw('COUNT(*) as total_count, COALESCE(ROUND(AVG(rating), 2), 0) as average_rating')
            ->first();

        return [
            'summary' => [
                'product_id'     => $product->id,
                'average_rating' => (float) ($stats->average_rating ?? 0),
                'reviews_count'  => (int) ($stats->total_count ?? 0),
            ],
            'items'   => $paginator->items(),
            'meta'    => [
                'current_page' => $paginator->currentPage(),
                'last_page'    => $paginator->lastPage(),
                'per_page'     => $paginator->perPage(),
                'total'        => $paginator->total(),
            ],
        ];
    }

    public function upsertForUser(int $userId, int|string $productId, int $rating, ?string $comment = null): ProductReview
    {
        $product = Product::find($productId);

        if (!$product) {
            throw new ModelNotFoundException('Ürün bulunamadı.');
        }

        $clampedRating = max(1, min(5, $rating));
        $trimmedComment = $comment !== null ? trim($comment) : null;

        return DB::transaction(function () use ($userId, $product, $clampedRating, $trimmedComment) {
            return ProductReview::updateOrCreate(
                [
                    'user_id'    => $userId,
                    'product_id' => $product->id,
                ],
                [
                    'rating'  => $clampedRating,
                    'comment' => $trimmedComment === '' ? null : $trimmedComment,
                ]
            )->load('user:id,name');
        });
    }

    public function deleteForUser(int $userId, int|string $productId): void
    {
        $deleted = ProductReview::where('user_id', $userId)
            ->where('product_id', $productId)
            ->delete();

        if ($deleted === 0) {
            throw new ModelNotFoundException('Bu ürüne ait değerlendirmeniz bulunamadı.');
        }
    }
}