<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\ReviewService;
use App\Traits\ApiResponse;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ProductReviewController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly ReviewService $reviewService
    ) {}

    public function index($productId)
    {
        try {
            $payload = $this->reviewService->listByProduct($productId);

            return $this->success($payload, 'Ürün değerlendirmeleri listelendi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }

    public function store(Request $request, $productId)
    {
        $validated = $request->validate([
            'rating'  => 'required|integer|min:1|max:5',
            'comment' => 'nullable|string|max:1000',
        ]);

        try {
            $review = $this->reviewService->upsertForUser(
                (int) Auth::id(),
                $productId,
                (int) $validated['rating'],
                $validated['comment'] ?? null
            );

            return $this->success($review, 'Değerlendirmeniz kaydedildi.', 201);
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }

    public function destroy($productId)
    {
        try {
            $this->reviewService->deleteForUser((int) Auth::id(), $productId);

            return $this->success(null, 'Değerlendirmeniz silindi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }
}
