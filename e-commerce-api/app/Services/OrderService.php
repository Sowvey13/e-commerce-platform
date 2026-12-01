<?php

namespace App\Services;

use App\Mail\OrderCreatedMail;
use App\Models\Address;
use App\Models\Cart;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Services\Shipping\FreeAboveThresholdShippingStrategy;
use App\Services\Shipping\ShippingCalculator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

class OrderService
{
    public function __construct(
        private readonly ?CouponService $couponService = null,
        private readonly ?ShippingCalculator $shippingCalculator = null,
        private readonly ?ProductService $productService = null
    ) {}

    public function listForUser(int $userId): Collection
    {
        return Order::with('items.product', 'address')
            ->where('user_id', $userId)
            ->latest()
            ->get();
    }

    public function findForUserOrFail(int $userId, int|string $orderId): Order
    {
        $order = Order::with('items.product', 'address')
            ->where('user_id', $userId)
            ->where('id', $orderId)
            ->first();

        if (!$order) {
            throw new \DomainException('Sipariş bulunamadı.');
        }

        return $order;
    }

    public function createFromCart(int $userId, int $addressId, ?string $couponCode = null): Order
    {
        $address = Address::where('user_id', $userId)
            ->where('id', $addressId)
            ->first();

        if (!$address) {
            throw new \InvalidArgumentException('Geçersiz adres seçimi.');
        }

        $couponService = $this->couponService ?? new CouponService();
        $shippingCalculator = $this->shippingCalculator
            ?? new ShippingCalculator(new FreeAboveThresholdShippingStrategy());
        $productService = $this->productService ?? new ProductService();

        return DB::transaction(function () use ($userId, $address, $couponCode, $couponService, $shippingCalculator, $productService) {
            $cart = Cart::with('items')
                ->where('user_id', $userId)
                ->lockForUpdate()
                ->first();

            if (!$cart || $cart->items->isEmpty()) {
                throw new \DomainException('Sepetiniz boş.');
            }

            $subtotalAmount = 0.0;
            $orderItemsPayload = [];

            foreach ($cart->items as $item) {
                $product = Product::lockForUpdate()->find($item->product_id);

                if (!$product || (isset($product->is_active) && !$product->is_active)) {
                    throw new \RuntimeException('Sepetteki bir ürün artık satışta değil.');
                }

                $variant = null;
                if ($item->product_variant_id) {
                    $variant = ProductVariant::lockForUpdate()->find($item->product_variant_id);
                } else {
                    $variant = ProductVariant::where('product_id', $product->id)
                        ->orderByDesc('is_default')
                        ->lockForUpdate()
                        ->first();
                }

                $stockTarget = $variant ?? $product;
                $label = $variant ? "{$product->name} ({$variant->name})" : $product->name;

                if ($stockTarget->stock < $item->quantity) {
                    throw new \RuntimeException(
                        "'{$label}' için yeterli stok bulunmuyor."
                    );
                }

                $unitPrice = $variant ? (float) $variant->price : (float) $product->price;
                $lineTotal = round($unitPrice * $item->quantity, 2);
                $subtotalAmount = round($subtotalAmount + $lineTotal, 2);

                $orderItemsPayload[] = [
                    'product_id'         => $product->id,
                    'product_variant_id' => $variant?->id,
                    'product_name'       => $product->name,
                    'variant_name'       => $variant?->name,
                    'variant_options'    => $variant?->options ? json_encode($variant->options) : null,
                    'unit_price'         => $unitPrice,
                    'quantity'           => $item->quantity,
                    'line_total'         => $lineTotal,
                ];

                $stockTarget->decrement('stock', $item->quantity);

                if ($variant && $product->variants()->count() === 1 && $variant->is_default) {
                    $product->update(['stock' => max(0, (int) $variant->fresh()->stock)]);
                }
            }

            $couponEval = $couponService->evaluate($couponCode, $subtotalAmount, true);
            $appliedCoupon = $couponEval['coupon'];
            $discountAmount = $couponEval['discount_amount'];

            $discountedSubtotal = max(0.0, round($subtotalAmount - $discountAmount, 2));
            $shippingFee = $shippingCalculator->calculateFee($discountedSubtotal);
            $totalAmount = round($discountedSubtotal + $shippingFee, 2);

            if ($appliedCoupon) {
                $couponService->incrementUsage($appliedCoupon);
            }

            $order = Order::create([
                'user_id'         => $userId,
                'address_id'      => $address->id,
                'coupon_code'     => $appliedCoupon?->code,
                'subtotal_amount' => $subtotalAmount,
                'discount_amount' => $discountAmount,
                'shipping_fee'    => $shippingFee,
                'total_amount'    => $totalAmount,
                'status'          => 'pending',
            ]);

            $order->items()->createMany($orderItemsPayload);

            $cart->items()->delete();
            $cart->delete();

            $productService->clearProductListCache();

            $loadedOrder = $order->load('items.product', 'address', 'user');

            if ($loadedOrder->user?->email) {
                try {
                    Mail::to($loadedOrder->user->email)->queue(new OrderCreatedMail($loadedOrder));
                } catch (\Throwable) {
                    // Mail sürücüsü veya kuyruk ortamı hazır değilse sipariş akışını kesmez
                }
            }

            return $loadedOrder;
        });
    }

    public function updateStatus(int|string $orderId, string $newStatus): Order
    {
        $couponService = $this->couponService ?? new CouponService();
        $productService = $this->productService ?? new ProductService();

        return DB::transaction(function () use ($orderId, $newStatus, $couponService, $productService) {
            $order = Order::with('items')
                ->where('id', $orderId)
                ->lockForUpdate()
                ->first();

            if (!$order) {
                throw new \DomainException('Sipariş bulunamadı.');
            }

            if (in_array($order->status, ['cancelled', 'delivered'], true)) {
                throw new \RuntimeException(
                    "'{$order->status}' durumundaki bir siparişin durumu güncellenemez."
                );
            }

            if ($newStatus === 'cancelled') {
                $this->restoreStock($order);
                $couponService->decrementUsageByCode($order->coupon_code);
                $productService->clearProductListCache();
            }

            $order->update([
                'status' => $newStatus,
            ]);

            return $order->load('items.product', 'address');
        });
    }

    public function cancelForUser(int $userId, int|string $orderId): Order
    {
        $couponService = $this->couponService ?? new CouponService();
        $productService = $this->productService ?? new ProductService();

        return DB::transaction(function () use ($userId, $orderId, $couponService, $productService) {
            $order = Order::with('items')
                ->where('user_id', $userId)
                ->where('id', $orderId)
                ->lockForUpdate()
                ->first();

            if (!$order) {
                throw new \DomainException('Sipariş bulunamadı.');
            }

            if ($order->status === 'cancelled') {
                throw new \RuntimeException('Bu sipariş zaten iptal edilmiş.');
            }

            if ($order->status !== 'pending') {
                throw new \RuntimeException('Yalnızca beklemedeki siparişler iptal edilebilir.');
            }

            $this->restoreStock($order);
            $couponService->decrementUsageByCode($order->coupon_code);

            $order->update([
                'status' => 'cancelled',
            ]);

            $productService->clearProductListCache();

            return $order->fresh()->load('items.product', 'address');
        });
    }

    public function payForUser(int $userId, int|string $orderId, string $simulate = 'success'): Order
    {
        return DB::transaction(function () use ($userId, $orderId, $simulate) {
            $order = Order::with('items.product', 'address')
                ->where('user_id', $userId)
                ->where('id', $orderId)
                ->lockForUpdate()
                ->first();

            if (!$order) {
                throw new \DomainException('Sipariş bulunamadı.');
            }

            if ($order->status === 'paid') {
                throw new \RuntimeException('Bu siparişin ödemesi zaten tamamlanmış.');
            }

            if ($order->status === 'cancelled') {
                throw new \RuntimeException('İptal edilmiş bir sipariş için ödeme alınamaz.');
            }

            if ($order->status !== 'pending') {
                throw new \RuntimeException('Yalnızca beklemedeki siparişler için ödeme alınabilir.');
            }

            if ($simulate === 'fail') {
                throw new \RuntimeException(
                    'Sahte ödeme işlemi başarısız oldu. Sipariş beklemede kaldı.'
                );
            }

            $order->update([
                'status' => 'paid',
            ]);

            return $order->fresh()->load('items.product', 'address');
        });
    }

    private function restoreStock(Order $order): void
    {
        foreach ($order->items as $item) {
            $variant = $item->product_variant_id
                ? ProductVariant::lockForUpdate()->find($item->product_variant_id)
                : null;

            if ($variant) {
                $variant->increment('stock', $item->quantity);
                $product = Product::lockForUpdate()->find($item->product_id);
                if ($product && $product->variants()->count() === 1 && $variant->is_default) {
                    $product->update(['stock' => (int) $variant->fresh()->stock]);
                }
                continue;
            }

            $product = Product::lockForUpdate()->find($item->product_id);
            if ($product) {
                $product->increment('stock', $item->quantity);
            }
        }
    }
}