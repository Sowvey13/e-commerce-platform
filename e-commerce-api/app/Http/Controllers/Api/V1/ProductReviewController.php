<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProductReviewRequest;
use App\Services\ReviewService;
use App\Traits\ApiResponse;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;

class ProductReviewController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly ReviewService $reviewService
    ) {}

    public function index(int|string $productId): JsonResponse
    {
        return $this->handleNotFound(
            fn () => $this->success(
                $this->reviewService->listByProduct($productId),
                'Ürün değerlendirmeleri listelendi.'
            )
        );
    }

    public function store(StoreProductReviewRequest $request, int|string $productId): JsonResponse
    {
        $validated = $request->validated();

        return $this->handleNotFound(
            fn () => $this->success(
                $this->reviewService->upsertForUser(
                    (int) Auth::id(),
                    $productId,
                    (int) $validated['rating'],
                    $validated['comment'] ?? null
                ),
                'Değerlendirmeniz kaydedildi.',
                201
            )
        );
    }

    public function destroy(int|string $productId): JsonResponse
    {
        return $this->handleNotFound(function () use ($productId) {
            $this->reviewService->deleteForUser((int) Auth::id(), $productId);

            return $this->success(null, 'Değerlendirmeniz silindi.');
        });
    }

    private function handleNotFound(callable $callback): JsonResponse
    {
        try {
            return $callback();
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }
}