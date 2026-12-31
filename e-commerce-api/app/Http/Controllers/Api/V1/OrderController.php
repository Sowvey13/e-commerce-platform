<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreOrderRequest;
use App\Http\Requests\UpdateOrderStatusRequest;
use App\Http\Resources\OrderResource;
use App\Services\OrderService;
use App\Traits\ApiResponse;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class OrderController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly OrderService $orderService
    ) {}

    public function index(): JsonResponse
    {
        $orders = $this->orderService->listForUser((int) Auth::id());

        $message = $orders->isEmpty()
            ? 'Henüz bir siparişiniz bulunmuyor.'
            : 'Siparişler başarıyla listelendi.';

        return $this->success(OrderResource::collection($orders), $message);
    }

    public function show(int|string $id): JsonResponse
    {
        return $this->handleAction(
            fn () => new OrderResource($this->orderService->findForUserOrFail((int) Auth::id(), $id)),
            'Sipariş detayları başarıyla getirildi.',
            200,
            'Sipariş detayları getirilirken bir hata oluştu.'
        );
    }

    public function store(StoreOrderRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $couponCode = $validated['coupon_code'] ?? $request->input('coupon_code');

        return $this->handleAction(
            fn () => new OrderResource(
                $this->orderService->createFromCart(
                    (int) Auth::id(),
                    (int) $validated['address_id'],
                    is_string($couponCode) ? $couponCode : null
                )
            ),
            'Sipariş başarıyla oluşturuldu.',
            201,
            'Sipariş oluşturulurken bir hata oluştu.'
        );
    }

    public function updateStatus(UpdateOrderStatusRequest $request, int|string $id): JsonResponse
    {
        $validated = $request->validated();

        return $this->handleAction(
            fn () => new OrderResource($this->orderService->updateStatus($id, $validated['status'])),
            'Sipariş durumu başarıyla güncellendi.',
            200,
            'Sipariş durumu güncellenirken bir hata oluştu.'
        );
    }

    public function cancel(int|string $id): JsonResponse
    {
        return $this->handleAction(
            fn () => new OrderResource($this->orderService->cancelForUser((int) Auth::id(), $id)),
            'Sipariş başarıyla iptal edildi ve stoklar iade edildi.',
            200,
            'Sipariş iptal edilirken bir hata oluştu.'
        );
    }

    public function pay(Request $request, int|string $id): JsonResponse
    {
        $validated = $request->validate([
            'payment_method' => 'nullable|string|in:card,bank_transfer,mock',
            'simulate'       => 'nullable|string|in:success,fail',
        ]);

        $simulate = $validated['simulate'] ?? 'success';
        $paymentMethod = $validated['payment_method'] ?? 'mock';

        return $this->handleAction(
            fn () => new OrderResource(
                $this->orderService->payForUser((int) Auth::id(), $id, $simulate, $paymentMethod)
            ),
            'Ödeme başarıyla tamamlandı.',
            200,
            'Ödeme işlemi sırasında bir hata oluştu.'
        );
    }

    private function handleAction(callable $callback, string $successMessage, int $statusCode, string $fallbackError): JsonResponse
    {
        try {
            $data = $callback();

            return $this->success($data, $successMessage, $statusCode);
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage() ?: 'Kayıt bulunamadı.', 404);
        } catch (\InvalidArgumentException $e) {
            return $this->error($e->getMessage(), 422);
        } catch (\DomainException $e) {
            return $this->error($e->getMessage(), 409);
        } catch (\RuntimeException $e) {
            return $this->error($e->getMessage(), 400);
        } catch (\Throwable) {
            return $this->error($fallbackError, 500);
        }
    }
}