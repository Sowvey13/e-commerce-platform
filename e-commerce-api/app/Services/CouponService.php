<?php

namespace App\Services;

use App\Models\Coupon;
use App\Models\Order;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;

class CouponService
{
    public function listActive(): Collection
    {
        return Coupon::where('is_active', true)
            ->where(function ($q) {
                $q->whereNull('expires_at')
                    ->orWhere('expires_at', '>=', Carbon::now());
            })
            ->where(function ($q) {
                $q->whereNull('max_uses')
                    ->orWhereColumn('used_count', '<', 'max_uses');
            })
            ->orderByDesc('id')
            ->get();
    }

    public function create(array $data): Coupon
    {
        $payload = [
            'code'             => strtoupper(trim($data['code'])),
            'type'             => $data['type'],
            'value'            => round((float) $data['value'], 2),
            'min_order_amount' => isset($data['min_order_amount']) ? round((float) $data['min_order_amount'], 2) : 0.0,
            'max_uses'         => $data['max_uses'] ?? null,
            'used_count'       => 0,
            'expires_at'       => $data['expires_at'] ?? null,
            'is_active'        => $data['is_active'] ?? true,
        ];

        return Coupon::create($payload);
    }

    /**
     * @return array{coupon: ?Coupon, discount_amount: float}
     */
    public function evaluate(
        ?string $code,
        float $subtotal,
        bool $lock = false,
        ?int $userId = null,
        ?int $perUserLimit = null
    ): array {
        if ($code === null || trim($code) === '') {
            return [
                'coupon'          => null,
                'discount_amount' => 0.0,
            ];
        }

        $normalizedCode = strtoupper(trim($code));

        $query = Coupon::where('code', $normalizedCode);
        if ($lock) {
            $query->lockForUpdate();
        }

        $coupon = $query->first();

        if (!$coupon || !$coupon->is_active) {
            throw new \InvalidArgumentException('Geçersiz veya aktif olmayan kupon kodu.');
        }

        if ($coupon->expires_at && Carbon::now()->greaterThan($coupon->expires_at)) {
            throw new \InvalidArgumentException('Bu kuponun kullanım süresi dolmuş.');
        }

        $minAmount = (float) ($coupon->min_order_amount ?? 0);
        if ($subtotal < $minAmount) {
            throw new \InvalidArgumentException(
                "Bu kuponu kullanabilmek için sepet tutarı en az {$minAmount} TL olmalıdır."
            );
        }

        if ($coupon->max_uses !== null && $coupon->used_count >= $coupon->max_uses) {
            throw new \InvalidArgumentException('Bu kuponun kullanım limiti dolmuş.');
        }

        if ($userId !== null && $perUserLimit !== null && $perUserLimit > 0) {
            $userUsageCount = Order::where('user_id', $userId)
                ->where('coupon_code', $normalizedCode)
                ->where('status', '!=', 'cancelled')
                ->count();

            if ($userUsageCount >= $perUserLimit) {
                throw new \InvalidArgumentException('Bu kupon için kullanıcı başı kullanım limitine ulaşıldı.');
            }
        }

        $discount = match ($coupon->type) {
            'percentage', 'percent' => round($subtotal * ((float) $coupon->value / 100), 2),
            'fixed'                 => round((float) $coupon->value, 2),
            default                 => throw new \InvalidArgumentException('Tanımsız kupon indirimi tipi.'),
        };

        $discount = min(round($subtotal, 2), max(0.0, $discount));

        return [
            'coupon'          => $coupon,
            'discount_amount' => round($discount, 2),
        ];
    }

    public function incrementUsage(Coupon $coupon): void
    {
        $coupon->increment('used_count');
    }

    public function decrementUsageByCode(?string $code): void
    {
        if (!$code) {
            return;
        }

        $coupon = Coupon::where('code', strtoupper(trim($code)))
            ->lockForUpdate()
            ->first();

        if ($coupon && $coupon->used_count > 0) {
            $coupon->decrement('used_count');
        }
    }
}