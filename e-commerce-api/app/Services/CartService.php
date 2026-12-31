<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CartService
{
    public function currentUserId(Request $request): ?int
    {
        return $request->user('sanctum')?->id;
    }

    private function extractGuestToken(Request $request): ?string
    {
        foreach ([$request->header('X-Cart-Token'), $request->cookie('cart_token')] as $token) {
            if (is_string($token) && trim($token) !== '') {
                return trim($token);
            }
        }

        return null;
    }

    /**
     * @return array{0: ?Cart, 1: ?string}
     */
    public function resolveCart(Request $request, bool $createIfMissing = false): array
    {
        $userId = $this->currentUserId($request);

        if ($userId) {
            $cart = Cart::with(['items.product', 'items.variant'])
                ->where('user_id', $userId)
                ->first();

            if (!$cart && $createIfMissing) {
                $cart = Cart::create([
                    'user_id'     => $userId,
                    'guest_token' => null,
                ]);
                $cart->load(['items.product', 'items.variant']);
            }

            return [$cart, null];
        }

        $guestToken = $this->extractGuestToken($request);

        if ($guestToken) {
            $cart = Cart::with(['items.product', 'items.variant'])
                ->where('guest_token', $guestToken)
                ->first();

            if (!$cart && $createIfMissing) {
                $cart = Cart::create([
                    'user_id'     => null,
                    'guest_token' => $guestToken,
                ]);
                $cart->load(['items.product', 'items.variant']);
            }

            return [$cart, $guestToken];
        }

        if ($createIfMissing) {
            $newToken = (string) Str::uuid();
            $cart = Cart::create([
                'user_id'     => null,
                'guest_token' => $newToken,
            ]);
            $cart->load(['items.product', 'items.variant']);

            return [$cart, $newToken];
        }

        return [null, null];
    }

    public function getCartData(Request $request): array
    {
        [$cart, $guestToken] = $this->resolveCart($request, false);

        if (!$cart) {
            $payload = [
                'items'    => [],
                'subtotal' => 0.0,
            ];

            if ($guestToken) {
                $payload['guest_token'] = $guestToken;
            }

            return $payload;
        }

        return $this->formatPayload($cart, $guestToken ?? $cart->guest_token);
    }

    public function addItem(Request $request, ?int $productId, int $quantity, ?int $variantId = null): array
    {
        [$cart, $token] = $this->resolveCart($request, true);

        DB::transaction(function () use ($cart, $productId, $quantity, $variantId) {
            [$product, $variant] = $this->resolveProductAndVariantForUpdate($productId, $variantId);

            $cartItem = $this->findCartItemForUpdate($cart->id, $product->id, $variant?->id);

            $newQuantity = ($cartItem ? $cartItem->quantity : 0) + $quantity;
            $availableStock = $this->availableStock($product, $variant);

            if ($availableStock < $newQuantity) {
                $label = $variant ? "{$product->name} ({$variant->name})" : $product->name;
                throw new \RuntimeException(
                    "'{$label}' için yeterli stok bulunmuyor. (Mevcut stok: {$availableStock})"
                );
            }

            if ($cartItem) {
                $cartItem->update([
                    'product_id'         => $product->id,
                    'product_variant_id' => $variant?->id,
                    'quantity'           => $newQuantity,
                ]);
            } else {
                CartItem::create([
                    'cart_id'            => $cart->id,
                    'product_id'         => $product->id,
                    'product_variant_id' => $variant?->id,
                    'quantity'           => $quantity,
                ]);
            }
        });

        $cart->unsetRelation('items');
        $cart->load(['items.product', 'items.variant']);

        return $this->formatPayload($cart, $token ?? $cart->guest_token);
    }

    public function updateItemQuantity(
        Request $request,
        int|string $itemOrProductId,
        int $quantity,
        ?int $variantId = null
    ): array {
        [$cart, $token] = $this->resolveCart($request, false);

        if (!$cart) {
            throw new \DomainException('Sepet bulunamadı.');
        }

        DB::transaction(function () use ($cart, $itemOrProductId, $quantity, $variantId) {
            $cartItem = $this->findCartItemForUpdate($cart->id, $itemOrProductId, $variantId);

            if (!$cartItem) {
                throw new \DomainException('Sepette böyle bir ürün bulunamadı.');
            }

            [$product, $variant] = $this->resolveProductAndVariantForUpdate(
                $cartItem->product_id,
                $cartItem->product_variant_id
            );

            $availableStock = $this->availableStock($product, $variant);

            if ($availableStock < $quantity) {
                $label = $variant ? "{$product->name} ({$variant->name})" : $product->name;
                throw new \RuntimeException(
                    "'{$label}' için yeterli stok bulunmuyor. (Mevcut stok: {$availableStock})"
                );
            }

            $cartItem->update(['quantity' => $quantity]);
        });

        $cart->unsetRelation('items');
        $cart->load(['items.product', 'items.variant']);

        return $this->formatPayload($cart, $token ?? $cart->guest_token);
    }

    public function removeItem(
        Request $request,
        int|string $itemOrProductId,
        ?int $variantId = null
    ): array {
        [$cart, $token] = $this->resolveCart($request, false);

        if (!$cart) {
            throw new \DomainException('Sepet bulunamadı.');
        }

        DB::transaction(function () use ($cart, $itemOrProductId, $variantId) {
            $cartItem = $this->findCartItemForUpdate($cart->id, $itemOrProductId, $variantId);

            if (!$cartItem) {
                throw new \DomainException('Sepette böyle bir ürün bulunamadı.');
            }

            $cartItem->delete();
        });

        $cart->unsetRelation('items');
        $cart->load(['items.product', 'items.variant']);

        return $this->formatPayload($cart, $token ?? $cart->guest_token);
    }

    public function clearCart(Request $request): array
    {
        [$cart, $token] = $this->resolveCart($request, false);

        if (!$cart) {
            $payload = [
                'items'    => [],
                'subtotal' => 0.0,
            ];

            if ($token) {
                $payload['guest_token'] = $token;
            }

            return $payload;
        }

        DB::transaction(function () use ($cart) {
            CartItem::where('cart_id', $cart->id)->lockForUpdate()->delete();
        });

        $cart->unsetRelation('items');
        $cart->load(['items.product', 'items.variant']);

        return $this->formatPayload($cart, $token ?? $cart->guest_token);
    }

    public function mergeGuestCart(int $userId, string $guestToken): array
    {
        return DB::transaction(function () use ($userId, $guestToken) {
            $guestCart = Cart::with(['items.product', 'items.variant'])
                ->where('guest_token', $guestToken)
                ->lockForUpdate()
                ->first();

            $userCart = Cart::with(['items.product', 'items.variant'])
                ->where('user_id', $userId)
                ->lockForUpdate()
                ->first();

            if (!$guestCart || $guestCart->items->isEmpty()) {
                $guestCart?->items()->delete();
                $guestCart?->delete();

                if (!$userCart) {
                    $userCart = Cart::create([
                        'user_id'     => $userId,
                        'guest_token' => null,
                    ]);
                }

                $userCart->unsetRelation('items');
                $userCart->load(['items.product', 'items.variant']);

                return $this->formatPayload($userCart, null);
            }

            if (!$userCart) {
                $guestCart->update([
                    'user_id'     => $userId,
                    'guest_token' => null,
                ]);

                $guestCart->unsetRelation('items');
                $guestCart->load(['items.product', 'items.variant']);

                return $this->formatPayload($guestCart, null);
            }

            foreach ($guestCart->items as $guestItem) {
                [$product, $variant] = $this->resolveProductAndVariantForUpdate(
                    $guestItem->product_id,
                    $guestItem->product_variant_id
                );

                $stockLimit = $this->availableStock($product, $variant);
                if ($stockLimit < 1) {
                    continue;
                }

                $userItem = $this->findCartItemForUpdate($userCart->id, $product->id, $variant?->id);

                $desiredQuantity = ($userItem ? $userItem->quantity : 0) + $guestItem->quantity;
                $finalQuantity = min($desiredQuantity, $stockLimit);

                if ($userItem) {
                    $userItem->update(['quantity' => $finalQuantity]);
                } else {
                    $userCart->items()->create([
                        'product_id'         => $product->id,
                        'product_variant_id' => $variant?->id,
                        'quantity'           => $finalQuantity,
                    ]);
                }
            }

            $guestCart->items()->delete();
            $guestCart->delete();

            $userCart->unsetRelation('items');
            $userCart->load(['items.product', 'items.variant']);

            return $this->formatPayload($userCart, null);
        });
    }

    /**
     * @return array{0: Product, 1: ?ProductVariant}
     */
    private function resolveProductAndVariantForUpdate(?int $productId, ?int $variantId): array
    {
        $variant = null;

        if ($variantId) {
            $variant = ProductVariant::lockForUpdate()->find($variantId);
            if (!$variant || !$variant->is_active) {
                throw new \RuntimeException('Seçilen ürün varyantı bulunamadı veya satışta değil.');
            }
            $product = Product::lockForUpdate()->find($variant->product_id);
        } else {
            $product = Product::lockForUpdate()->find($productId);
            if ($product) {
                $variant = ProductVariant::where('product_id', $product->id)
                    ->where('is_active', true)
                    ->orderByDesc('is_default')
                    ->lockForUpdate()
                    ->first();
            }
        }

        if (!$product || (isset($product->is_active) && !$product->is_active)) {
            throw new \RuntimeException('Bu ürün şu anda satışta değil.');
        }

        return [$product, $variant];
    }

    private function findCartItemForUpdate(
        int $cartId,
        int|string $itemOrProductId,
        ?int $variantId = null
    ): ?CartItem {
        if ($variantId !== null) {
            $exact = CartItem::where('cart_id', $cartId)
                ->where('product_id', $itemOrProductId)
                ->where('product_variant_id', $variantId)
                ->lockForUpdate()
                ->first();

            if ($exact) {
                return $exact;
            }
        }

        $byProductWithoutVariant = CartItem::where('cart_id', $cartId)
            ->where('product_id', $itemOrProductId)
            ->whereNull('product_variant_id')
            ->lockForUpdate()
            ->first();

        if ($byProductWithoutVariant) {
            return $byProductWithoutVariant;
        }

        return CartItem::where('cart_id', $cartId)
            ->where('id', $itemOrProductId)
            ->lockForUpdate()
            ->first();
    }

    private function availableStock(Product $product, ?ProductVariant $variant): int
    {
        return $variant ? (int) $variant->stock : (int) $product->stock;
    }

    private function resolveUnitPrice(array $item): float
    {
        if (isset($item['variant']['price']) && $item['variant']['price'] !== null) {
            return (float) $item['variant']['price'];
        }

        $price = (float) ($item['product']['price'] ?? 0);
        $discount = $item['product']['discount_price'] ?? null;

        if ($discount !== null && $discount !== '' && (float) $discount > 0 && (float) $discount < $price) {
            return (float) $discount;
        }

        return $price;
    }

    private function formatPayload(Cart $cart, ?string $guestToken): array
    {
        $data = $cart->toArray();
        $subtotal = 0.0;

        if (!empty($data['items']) && is_array($data['items'])) {
            foreach ($data['items'] as &$item) {
                $unitPrice = $this->resolveUnitPrice($item);
                $qty = (int) ($item['quantity'] ?? 0);
                $lineTotal = round($unitPrice * $qty, 2);

                $item['unit_price'] = $unitPrice;
                $item['line_total'] = $lineTotal;
                $subtotal = round($subtotal + $lineTotal, 2);
            }
            unset($item);
        }

        $data['subtotal'] = $subtotal;

        if ($guestToken) {
            $data['guest_token'] = $guestToken;
        }

        return $data;
    }
}