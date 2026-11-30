<?php

namespace App\Services;

use App\Models\Address;
use App\Models\Cart;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class OrderService
{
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

    public function createFromCart(int $userId, int $addressId): Order
    {
        $address = Address::where('user_id', $userId)
            ->where('id', $addressId)
            ->first();

        if (!$address) {
            throw new \InvalidArgumentException('Geçersiz adres seçimi.');
        }

        return DB::transaction(function () use ($userId, $address) {
            $cart = Cart::with('items')
                ->where('user_id', $userId)
                ->lockForUpdate()
                ->first();

            if (!$cart || $cart->items->isEmpty()) {
                throw new \DomainException('Sepetiniz boş.');
            }

            $totalAmount = 0.0;
            $orderItemsPayload = [];

            foreach ($cart->items as $item) {
                $product = Product::lockForUpdate()->find($item->product_id);

                if (!$product || (isset($product->is_active) && !$product->is_active)) {
                    throw new \RuntimeException('Sepetteki bir ürün artık satışta değil.');
                }

                if ($product->stock < $item->quantity) {
                    throw new \RuntimeException(
                        "'{$product->name}' ürünü için yeterli stok bulunmuyor."
                    );
                }

                $unitPrice = (float) $product->price;
                $lineTotal = round($unitPrice * $item->quantity, 2);
                $totalAmount = round($totalAmount + $lineTotal, 2);

                $orderItemsPayload[] = [
                    'product_id'   => $product->id,
                    'product_name' => $product->name,
                    'unit_price'   => $unitPrice,
                    'quantity'     => $item->quantity,
                ];

                $product->decrement('stock', $item->quantity);
            }

            $order = Order::create([
                'user_id'      => $userId,
                'address_id'   => $address->id,
                'total_amount' => $totalAmount,
                'status'       => 'pending',
            ]);

            $order->items()->createMany($orderItemsPayload);

            $cart->items()->delete();
            $cart->delete();

            return $order->load('items.product', 'address');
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

            if (in_array($order->status, ['cancelled', 'delivered'], true)) {
                throw new \RuntimeException(
                    "'{$order->status}' durumundaki bir siparişin durumu güncellenemez."
                );
            }

            if ($newStatus === 'cancelled') {
                $this->restoreStock($order);
            }

            $order->update([
                'status' => $newStatus,
            ]);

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

            $order->update([
                'status' => 'cancelled',
            ]);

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
            $product = Product::lockForUpdate()->find($item->product_id);

            if ($product) {
                $product->increment('stock', $item->quantity);
            }
        }
    }
}