<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\CouponService;
use App\Services\Shipping\FreeAboveThresholdShippingStrategy;
use App\Services\Shipping\ShippingCalculator;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;

class CouponController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly CouponService $couponService
    ) {}

    public function index()
    {
        return $this->success(
            $this->couponService->listActive(),
            'Aktif kuponlar listelendi.'
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'code'             => 'required|string|max:50|unique:coupons,code',
            'type'             => 'required|in:percentage,fixed',
            'value'            => 'required|numeric|min:0.01',
            'min_order_amount' => 'nullable|numeric|min:0',
            'max_uses'         => 'nullable|integer|min:1',
            'expires_at'       => 'nullable|date',
            'is_active'        => 'nullable|boolean',
        ]);

        $coupon = $this->couponService->create($validated);

        return $this->success($coupon, 'Kupon oluşturuldu.', 201);
    }

    public function preview(Request $request)
    {
        $validated = $request->validate([
            'subtotal'    => 'required|numeric|min:0',
            'coupon_code' => 'nullable|string|max:50',
            'code'        => 'nullable|string|max:50',
        ]);

        $subtotal = round((float) $validated['subtotal'], 2);
        $rawCode = $validated['coupon_code'] ?? $validated['code'] ?? null;

        try {
            $userId = $request->user()?->id;
            $result = $this->couponService->evaluate($rawCode, $subtotal, false, $userId);
            $discount = $result['discount_amount'];
            $discountedSubtotal = max(0.0, round($subtotal - $discount, 2));

            $calculator = new ShippingCalculator(new FreeAboveThresholdShippingStrategy());
            $shippingFee = $calculator->calculateFee($discountedSubtotal);
            $totalAmount = round($discountedSubtotal + $shippingFee, 2);

            return $this->success([
                'subtotal_amount' => $subtotal,
                'coupon_code'     => $result['coupon']?->code,
                'discount_amount' => $discount,
                'shipping_fee'    => $shippingFee,
                'total_amount'    => $totalAmount,
            ], 'Tutar önizlemesi hesaplandı.');
        } catch (\InvalidArgumentException $e) {
            return $this->error($e->getMessage(), 422);
        }
    }
}