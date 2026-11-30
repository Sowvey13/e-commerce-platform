<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\CartService;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;

class CartController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly CartService $cartService
    ) {}

    public function index(Request $request)
    {
        $payload = $this->cartService->getCartData($request);
        $message = empty($payload['items']) && !isset($payload['id'])
            ? 'Sepet boş.'
            : 'Sepet başarıyla görüntülendi.';

        return $this->success($payload, $message);
    }

    public function store(Request $request)
    {
        $validatedData = $request->validate([
            'product_id'         => 'required_without:product_variant_id|nullable|integer|exists:products,id',
            'product_variant_id' => 'nullable|integer|exists:product_variants,id',
            'quantity'           => 'required|integer|min:1',
        ]);

        try {
            $payload = $this->cartService->addItem(
                $request,
                isset($validatedData['product_id']) ? (int) $validatedData['product_id'] : null,
                (int) $validatedData['quantity'],
                isset($validatedData['product_variant_id']) ? (int) $validatedData['product_variant_id'] : null
            );

            return $this->success($payload, 'Ürün sepete başarıyla eklendi.', 201);
        } catch (\RuntimeException $e) {
            return $this->error($e->getMessage(), 400);
        } catch (\Throwable $e) {
            return $this->error('Ürün sepete eklenirken bir hata oluştu.', 500);
        }
    }

    public function update(Request $request, $productId)
    {
        $validatedData = $request->validate([
            'quantity' => 'required|integer|min:1',
        ]);

        try {
            $payload = $this->cartService->updateItemQuantity(
                $request,
                $productId,
                (int) $validatedData['quantity']
            );

            return $this->success($payload, 'Sepet başarıyla güncellendi.');
        } catch (\DomainException $e) {
            return $this->error($e->getMessage(), 404);
        } catch (\RuntimeException $e) {
            return $this->error($e->getMessage(), 400);
        } catch (\Throwable $e) {
            return $this->error('Sepet güncellenirken bir hata oluştu.', 500);
        }
    }

    public function destroy(Request $request, $productId)
    {
        try {
            $payload = $this->cartService->removeItem($request, $productId);

            return $this->success($payload, 'Ürün sepetten başarıyla silindi.');
        } catch (\DomainException $e) {
            return $this->error($e->getMessage(), 404);
        } catch (\Throwable $e) {
            return $this->error('Ürün sepetten silinirken bir hata oluştu.', 500);
        }
    }

    public function merge(Request $request)
    {
        $userId = $this->cartService->currentUserId($request);

        if (!$userId) {
            return $this->error('Sepet birleştirmek için giriş yapmalısınız.', 401);
        }

        $validated = $request->validate([
            'guest_token' => 'nullable|string',
        ]);

        $guestToken = $request->header('X-Cart-Token') ?: ($validated['guest_token'] ?? null);

        if (!$guestToken) {
            return $this->error('Misafir sepet token\'ı bulunamadı.', 400);
        }

        try {
            $payload = $this->cartService->mergeGuestCart($userId, $guestToken);

            return $this->success($payload, 'Sepetler başarıyla birleştirildi.');
        } catch (\Throwable $e) {
            return $this->error('Sepetler birleştirilirken bir hata oluştu.', 500);
        }
    }
}