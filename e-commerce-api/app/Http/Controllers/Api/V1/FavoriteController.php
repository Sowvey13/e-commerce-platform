<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\FavoriteService;
use App\Traits\ApiResponse;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class FavoriteController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly FavoriteService $favoriteService
    ) {}

    public function index()
    {
        $favorites = $this->favoriteService->listForUser((int) Auth::id());

        return $this->success($favorites, 'Favori listesi başarıyla getirildi.');
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'product_id' => 'required|integer|exists:products,id',
        ]);

        try {
            $favorite = $this->favoriteService->add((int) Auth::id(), (int) $validated['product_id']);

            return $this->success($favorite, 'Ürün favorilere eklendi.', 201);
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }

    public function destroy($productId)
    {
        try {
            $this->favoriteService->remove((int) Auth::id(), $productId);

            return $this->success(null, 'Ürün favorilerden çıkarıldı.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }

    public function moveToCart(Request $request, $productId)
    {
        $validated = $request->validate([
            'quantity'           => 'nullable|integer|min:1',
            'product_variant_id' => 'nullable|integer|exists:product_variants,id',
        ]);

        try {
            $cartPayload = $this->favoriteService->moveToCart(
                $request,
                (int) Auth::id(),
                $productId,
                (int) ($validated['quantity'] ?? 1),
                isset($validated['product_variant_id']) ? (int) $validated['product_variant_id'] : null
            );

            return $this->success($cartPayload, 'Favori ürün sepete eklendi.', 201);
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        } catch (\RuntimeException $e) {
            return $this->error($e->getMessage(), 400);
        }
    }
}