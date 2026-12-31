<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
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

    public function adminIndex(Request $request)
    {
        $perPage = (int) $request->query('per_page', 10);
        $perPage = max(1, min(100, $perPage));

        $query = Coupon::query()->latest();

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where('code', 'like', "%{$search}%");
        }

        $status = trim((string) $request->query('status', ''));
        if ($status !== '') {
            if ($status === 'active') {
                $query->where(function ($q) {
                    $q->where('status', 'active')
                        ->orWhere(function ($sub) {
                            $sub->whereNull('status')->where('is_active', true);
                        });
                });
            } elseif ($status === 'inactive') {
                $query->where(function ($q) {
                    $q->where('status', 'inactive')
                        ->orWhere(function ($sub) {
                            $sub->whereNull('status')->where('is_active', false);
                        });
                });
            } else {
                $query->where('status', $status);
            }
        }

        $paginator = $query->paginate($perPage);

        return $this->success([
            'items' => $paginator->items(),
            'meta'  => [
                'current_page' => $paginator->currentPage(),
                'last_page'    => $paginator->lastPage(),
                'per_page'     => $paginator->perPage(),
                'total'        => $paginator->total(),
            ],
        ], 'Kuponlar listelendi.');
    }

    public function show(Coupon $coupon)
    {
        return $this->success($coupon, 'Kupon detayı getirildi.');
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'code'             => 'required|string|max:50|unique:coupons,code',
            'type'             => 'required|in:percentage,fixed',
            'value'            => 'required|numeric|min:0.01',
            'min_order_amount' => 'nullable|numeric|min:0',
            'max_uses'         => 'nullable|integer|min:1',
            'starts_at'        => 'nullable|date',
            'expires_at'       => 'nullable|date',
            'status'           => 'nullable|in:draft,active,inactive',
            'is_active'        => 'nullable|boolean',
        ]);

        $validated['code'] = strtoupper(trim($validated['code']));

        if (isset($validated['status']) && ! array_key_exists('is_active', $validated)) {
            $validated['is_active'] = $validated['status'] === 'active';
        } elseif (! isset($validated['status']) && array_key_exists('is_active', $validated)) {
            $validated['status'] = $validated['is_active'] ? 'active' : 'inactive';
        }

        $coupon = $this->couponService->create($validated);

        return $this->success($coupon, 'Kupon oluşturuldu.', 201);
    }

    public function update(Request $request, Coupon $coupon)
    {
        $validated = $request->validate([
            'code'             => 'sometimes|required|string|max:50|unique:coupons,code,' . $coupon->id,
            'type'             => 'sometimes|required|in:percentage,fixed',
            'value'            => 'sometimes|required|numeric|min:0.01',
            'min_order_amount' => 'nullable|numeric|min:0',
            'max_uses'         => 'nullable|integer|min:1',
            'starts_at'        => 'nullable|date',
            'expires_at'       => 'nullable|date',
            'status'           => 'nullable|in:draft,active,inactive',
            'is_active'        => 'nullable|boolean',
        ]);

        if (isset($validated['code'])) {
            $validated['code'] = strtoupper(trim($validated['code']));
        }

        if (isset($validated['status']) && ! array_key_exists('is_active', $validated)) {
            $validated['is_active'] = $validated['status'] === 'active';
        } elseif (! isset($validated['status']) && array_key_exists('is_active', $validated)) {
            $validated['status'] = $validated['is_active'] ? 'active' : 'inactive';
        }

        $coupon->update($validated);

        return $this->success($coupon->fresh(), 'Kupon güncellendi.');
    }

    public function destroy(Coupon $coupon)
    {
        $coupon->delete();

        return $this->success(null, 'Kupon silindi.');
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