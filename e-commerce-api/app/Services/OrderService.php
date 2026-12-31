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
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class OrderService
{
    private const ALLOWED_TRANSITIONS = [
        'pending'    => ['paid', 'processing', 'shipped', 'delivered', 'cancelled'],
        'paid'       => ['processing', 'shipped', 'delivered', 'cancelled'],
        'processing' => ['shipped', 'delivered', 'cancelled'],
        'shipped'    => ['delivered'],
        'delivered'  => [],
        'cancelled'  => [],
    ];

    public function __construct(
        private readonly CouponService $couponService = new CouponService(),
        private readonly ShippingCalculator $shippingCalculator = new ShippingCalculator(
            new FreeAboveThresholdShippingStrategy()
        ),
        private readonly ProductService $productService = new ProductService()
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

        return DB::transaction(function () use ($userId, $address, $couponCode) {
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
                [$product, $variant] = $this->lockProductAndVariant(
                    (int) $item->product_id,
                    $item->product_variant_id ? (int) $item->product_variant_id : null
                );

                if (!$product || (isset($product->is_active) && !$product->is_active)) {
                    throw new \RuntimeException('Sepetteki bir ürün artık satışta değil.');
                }

                $stockTarget = $variant ?? $product;
                $label = $variant ? "{$product->name} ({$variant->name})" : $product->name;

                if ($stockTarget->stock < $item->quantity) {
                    throw new \RuntimeException(
                        "'{$label}' için yeterli stok bulunmuyor."
                    );
                }

                $unitPrice = $this->resolveUnitPrice($product, $variant);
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

                if ($variant) {
                    $this->syncProductStockFromVariants($product);
                }
            }

            $couponEval = $this->couponService->evaluate($couponCode, $subtotalAmount, true);
            $appliedCoupon = $couponEval['coupon'];
            $discountAmount = $couponEval['discount_amount'];

            $discountedSubtotal = max(0.0, round($subtotalAmount - $discountAmount, 2));
            $shippingFee = $this->shippingCalculator->calculateFee($discountedSubtotal);
            $totalAmount = round($discountedSubtotal + $shippingFee, 2);

            if ($appliedCoupon) {
                $this->couponService->incrementUsage($appliedCoupon);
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
                'payment_status'  => 'unpaid',
            ]);

            $order->items()->createMany($orderItemsPayload);

            $cart->items()->delete();
            $cart->delete();

            $this->productService->clearProductListCache();

            $loadedOrder = $order->load('items.product', 'address', 'user');

            if ($loadedOrder->user?->email) {
                try {
                    Mail::to($loadedOrder->user->email)->queue(new OrderCreatedMail($loadedOrder));
                } catch (\Throwable $e) {
                    Log::warning('Sipariş onay maili kuyruğa eklenemedi.', [
                        'order_id' => $loadedOrder->id,
                        'error'    => $e->getMessage(),
                    ]);
                }
            }

            return $loadedOrder;
        });
    }

    public function updateStatus(int|string $orderId, string $newStatus): Order
    {
        return DB::transaction(function () use ($orderId, $newStatus) {
            $order = Order::with('items')
                ->where('id', $orderId)
                ->lockForUpdate()
                ->first();

            if (!$order) {
                throw new \DomainException('Sipariş bulunamadı.');
            }

            $allowedNext = self::ALLOWED_TRANSITIONS[$order->status] ?? [];
            if (!in_array($newStatus, $allowedNext, true)) {
                throw new \RuntimeException(
                    "'{$order->status}' durumundan '{$newStatus}' durumuna geçiş yapılamaz."
                );
            }

            $updates = ['status' => $newStatus];

            if ($newStatus === 'paid') {
                $updates['payment_status'] = 'paid';
                $updates['paid_at'] = $order->paid_at ?? now();
            } elseif ($newStatus === 'cancelled') {
                $this->restoreStock($order);
                $this->couponService->decrementUsageByCode($order->coupon_code);
                $this->productService->clearProductListCache();

                if ($order->payment_status === 'paid' || $order->status === 'paid') {
                    $updates['payment_status'] = 'refunded';
                }
            }

            $order->update($updates);

            return $order->load('items.product', 'address');
        });
    }

    public function cancelForUser(int $userId, int|string $orderId): Order
    {
        return DB::transaction(function () use ($userId, $orderId) {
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
            $this->couponService->decrementUsageByCode($order->coupon_code);

            $order->update([
                'status'         => 'cancelled',
                'payment_status' => $order->payment_status === 'paid' ? 'refunded' : 'unpaid',
            ]);

            $this->productService->clearProductListCache();

            return $order->fresh()->load('items.product', 'address');
        });
    }

    public function payForUser(
        int $userId,
        int|string $orderId,
        string $simulate = 'success',
        string $paymentMethod = 'mock'
    ): Order {
        return DB::transaction(function () use ($userId, $orderId, $simulate, $paymentMethod) {
            $order = Order::with('items.product', 'address')
                ->where('user_id', $userId)
                ->where('id', $orderId)
                ->lockForUpdate()
                ->first();

            if (!$order) {
                throw new \DomainException('Sipariş bulunamadı.');
            }

            if ($order->status === 'paid' || $order->payment_status === 'paid') {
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
                'status'         => 'paid',
                'payment_status' => 'paid',
                'payment_method' => $paymentMethod,
                'paid_at'        => now(),
            ]);

            return $order->fresh()->load('items.product', 'address');
        });
    }

    /**
     * @return array{0: ?Product, 1: ?ProductVariant}
     */
    private function lockProductAndVariant(int $productId, ?int $variantId): array
    {
        $product = Product::lockForUpdate()->find($productId);
        if (!$product) {
            return [null, null];
        }

        if ($variantId) {
            $variant = ProductVariant::lockForUpdate()->find($variantId);
            return [$product, $variant];
        }

        return [$product, null];
    }

    private function resolveUnitPrice(Product $product, ?ProductVariant $variant): float
    {
        if ($variant) {
            return (float) $variant->price;
        }

        $discount = $product->discount_price;
        if ($discount !== null && $discount !== '' && (float) $discount > 0 && (float) $discount < (float) $product->price) {
            return (float) $discount;
        }

        return (float) $product->price;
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
                if ($product) {
                    $this->syncProductStockFromVariants($product);
                }
                continue;
            }

            $product = Product::lockForUpdate()->find($item->product_id);
            if ($product) {
                $product->increment('stock', $item->quantity);
            }
        }
    }

    private function syncProductStockFromVariants(Product $product): void
    {
        if ($product->variants()->exists()) {
            $totalVariantStock = (int) $product->variants()->sum('stock');
            $product->update(['stock' => max(0, $totalVariantStock)]);
        }
    }
}