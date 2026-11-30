<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreOrderRequest;
use App\Http\Requests\UpdateOrderStatusRequest;
use App\Http\Resources\OrderResource;
use App\Services\OrderService;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class OrderController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly OrderService $orderService
    ) {}

    public function index()
    {
        $orders = $this->orderService->listForUser((int) Auth::id());

        if ($orders->isEmpty()) {
            return $this->success([], 'Henüz bir siparişiniz bulunmuyor.');
        }

        return $this->success(OrderResource::collection($orders), 'Siparişler başarıyla listelendi.');
    }

    public function show($id)
    {
        try {
            $order = $this->orderService->findForUserOrFail((int) Auth::id(), $id);

            return $this->success(new OrderResource($order), 'Sipariş detayları başarıyla getirildi.');
        } catch (\DomainException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }

    public function store(StoreOrderRequest $request)
    {
        $validatedData = $request->validated();
        $couponCode = $validatedData['coupon_code'] ?? $request->input('coupon_code');

        try {
            $order = $this->orderService->createFromCart(
                (int) Auth::id(),
                (int) $validatedData['address_id'],
                is_string($couponCode) ? $couponCode : null
            );

            return $this->success(new OrderResource($order), 'Sipariş başarıyla oluşturuldu.', 201);
        } catch (\InvalidArgumentException $e) {
            return $this->error($e->getMessage(), 422);
        } catch (\DomainException|\RuntimeException $e) {
            return $this->error($e->getMessage(), 400);
        } catch (\Throwable $e) {
            return $this->error('Sipariş oluşturulurken bir hata oluştu.', 500);
        }
    }

    public function updateStatus(UpdateOrderStatusRequest $request, $id)
    {
        $user = $request->user();

        if (!$user || $user->role !== 'admin') {
            return $this->error('Bu işlem için yetkiniz bulunmuyor.', 403);
        }

        $validatedData = $request->validated();

        try {
            $updatedOrder = $this->orderService->updateStatus($id, $validatedData['status']);

            return $this->success(new OrderResource($updatedOrder), 'Sipariş durumu başarıyla güncellendi.');
        } catch (\DomainException $e) {
            return $this->error($e->getMessage(), 404);
        } catch (\RuntimeException $e) {
            return $this->error($e->getMessage(), 400);
        } catch (\Throwable $e) {
            return $this->error('Sipariş durumu güncellenirken bir hata oluştu.', 500);
        }
    }

    public function cancel($id)
    {
        try {
            $cancelledOrder = $this->orderService->cancelForUser((int) Auth::id(), $id);

            return $this->success(
                new OrderResource($cancelledOrder),
                'Sipariş başarıyla iptal edildi ve stoklar iade edildi.'
            );
        } catch (\DomainException $e) {
            return $this->error($e->getMessage(), 404);
        } catch (\RuntimeException $e) {
            return $this->error($e->getMessage(), 400);
        } catch (\Throwable $e) {
            return $this->error('Sipariş iptal edilirken bir hata oluştu.', 500);
        }
    }

    public function pay(Request $request, $id)
    {
        $validatedData = $request->validate([
            'payment_method' => 'nullable|string|in:card,bank_transfer,mock',
            'simulate'       => 'nullable|string|in:success,fail',
        ]);

        $simulate = $validatedData['simulate'] ?? 'success';

        try {
            $paidOrder = $this->orderService->payForUser((int) Auth::id(), $id, $simulate);

            return $this->success(new OrderResource($paidOrder), 'Ödeme başarıyla tamamlandı.');
        } catch (\DomainException $e) {
            return $this->error($e->getMessage(), 404);
        } catch (\RuntimeException $e) {
            return $this->error($e->getMessage(), 400);
        } catch (\Throwable $e) {
            return $this->error('Ödeme işlemi sırasında bir hata oluştu.', 500);
        }
    }
}