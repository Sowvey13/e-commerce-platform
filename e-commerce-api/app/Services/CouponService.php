<?php

namespace App\Services;

use App\Models\Coupon;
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
            ->orderByDesc('id')
            ->get();
    }

    public function create(array $data): Coupon
    {
        $data['code'] = strtoupper(trim($data['code']));

        return Coupon::create($data);
    }

    /**
     * @return array{coupon: ?Coupon, discount_amount: float}
     */
    public function evaluate(?string $code, float $subtotal, bool $lock = false): array
    {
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

        $minAmount = (float) $coupon->min_order_amount;
        if ($subtotal < $minAmount) {
            throw new \InvalidArgumentException(
                "Bu kuponu kullanabilmek için sepet tutarı en az {$minAmount} TL olmalıdır."
            );
        }

        if ($coupon->max_uses !== null && $coupon->used_count >= $coupon->max_uses) {
            throw new \InvalidArgumentException('Bu kuponun kullanım limiti dolmuş.');
        }

        $discount = match ($coupon->type) {
            'percentage' => round($subtotal * ((float) $coupon->value / 100), 2),
            'fixed'      => round((float) $coupon->value, 2),
            default      => throw new \InvalidArgumentException('Tanımsız kupon indirimi tipi.'),
        };

        $discount = min($subtotal, max(0.0, $discount));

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