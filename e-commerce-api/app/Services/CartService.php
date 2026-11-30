<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CartService
{
    public function currentUserId(Request $request): ?int
    {
        return $request->user('sanctum')?->id;
    }

    /**
     * @return array{0: ?Cart, 1: ?string}
     */
    public function resolveCart(Request $request, bool $createIfMissing = false): array
    {
        $userId = $this->currentUserId($request);

        if ($userId) {
            $cart = Cart::with('items.product')
                ->where('user_id', $userId)
                ->first();

            if (!$cart && $createIfMissing) {
                $cart = Cart::create([
                    'user_id'     => $userId,
                    'guest_token' => null,
                ]);
                $cart->load('items.product');
            }

            return [$cart, null];
        }

        $guestToken = $request->header('X-Cart-Token');

        if ($guestToken) {
            $cart = Cart::with('items.product')
                ->where('guest_token', $guestToken)
                ->first();

            if (!$cart && $createIfMissing) {
                $cart = Cart::create([
                    'user_id'     => null,
                    'guest_token' => $guestToken,
                ]);
                $cart->load('items.product');
            }

            return [$cart, $guestToken];
        }

        if ($createIfMissing) {
            $newToken = (string) Str::uuid();
            $cart = Cart::create([
                'user_id'     => null,
                'guest_token' => $newToken,
            ]);
            $cart->load('items.product');

            return [$cart, $newToken];
        }

        return [null, null];
    }

    public function getCartData(Request $request): array
    {
        [$cart, $guestToken] = $this->resolveCart($request, false);

        if (!$cart) {
            $payload = ['items' => []];

            if ($guestToken) {
                $payload['guest_token'] = $guestToken;
            }

            return $payload;
        }

        return $this->formatPayload($cart, $guestToken ?? $cart->guest_token);
    }

    public function addItem(Request $request, int $productId, int $quantity): array
    {
        [$cart, $token] = $this->resolveCart($request, true);

        DB::transaction(function () use ($cart, $productId, $quantity) {
            $product = Product::lockForUpdate()->find($productId);

            if (!$product || (isset($product->is_active) && !$product->is_active)) {
                throw new \RuntimeException('Bu ürün şu anda satışta değil.');
            }

            $cartItem = CartItem::where('cart_id', $cart->id)
                ->where('product_id', $product->id)
                ->lockForUpdate()
                ->first();

            $newQuantity = ($cartItem ? $cartItem->quantity : 0) + $quantity;

            if ($product->stock < $newQuantity) {
                throw new \RuntimeException(
                    "'{$product->name}' ürünü için yeterli stok bulunmuyor. (Mevcut stok: {$product->stock})"
                );
            }

            if ($cartItem) {
                $cartItem->update(['quantity' => $newQuantity]);
            } else {
                CartItem::create([
                    'cart_id'    => $cart->id,
                    'product_id' => $product->id,
                    'quantity'   => $quantity,
                ]);
            }
        });

        $cart->load('items.product');

        return $this->formatPayload($cart, $token ?? $cart->guest_token);
    }

    public function updateItemQuantity(Request $request, int|string $productId, int $quantity): array
    {
        [$cart, $token] = $this->resolveCart($request, false);

        if (!$cart) {
            throw new \DomainException('Sepet bulunamadı.');
        }

        DB::transaction(function () use ($cart, $productId, $quantity) {
            $cartItem = CartItem::where('cart_id', $cart->id)
                ->where('product_id', $productId)
                ->lockForUpdate()
                ->first();

            if (!$cartItem) {
                throw new \DomainException('Sepette böyle bir ürün bulunamadı.');
            }

            $product = Product::lockForUpdate()->find($productId);

            if (!$product || (isset($product->is_active) && !$product->is_active)) {
                throw new \RuntimeException('Bu ürün şu anda satışta değil.');
            }

            if ($product->stock < $quantity) {
                throw new \RuntimeException(
                    "'{$product->name}' ürünü için yeterli stok bulunmuyor. (Mevcut stok: {$product->stock})"
                );
            }

            $cartItem->update(['quantity' => $quantity]);
        });

        $cart->load('items.product');

        return $this->formatPayload($cart, $token ?? $cart->guest_token);
    }

    public function removeItem(Request $request, int|string $productId): array
    {
        [$cart, $token] = $this->resolveCart($request, false);

        if (!$cart) {
            throw new \DomainException('Sepet bulunamadı.');
        }

        $cartItem = CartItem::where('cart_id', $cart->id)
            ->where('product_id', $productId)
            ->first();

        if (!$cartItem) {
            throw new \DomainException('Sepette böyle bir ürün bulunamadı.');
        }

        $cartItem->delete();
        $cart->load('items.product');

        return $this->formatPayload($cart, $token ?? $cart->guest_token);
    }

    public function mergeGuestCart(int $userId, string $guestToken): array
    {
        $guestCart = Cart::with('items.product')
            ->where('guest_token', $guestToken)
            ->first();

        $userCart = Cart::with('items.product')
            ->where('user_id', $userId)
            ->first();

        if (!$guestCart || $guestCart->items->isEmpty()) {
            if ($guestCart) {
                $guestCart->delete();
            }

            if (!$userCart) {
                $userCart = Cart::create([
                    'user_id'     => $userId,
                    'guest_token' => null,
                ]);
            }

            $userCart->load('items.product');

            return $this->formatPayload($userCart, null);
        }

        if (!$userCart) {
            $guestCart->update([
                'user_id'     => $userId,
                'guest_token' => null,
            ]);

            $guestCart->load('items.product');

            return $this->formatPayload($guestCart, null);
        }

        DB::transaction(function () use ($guestCart, $userCart) {
            foreach ($guestCart->items as $guestItem) {
                $product = Product::lockForUpdate()->find($guestItem->product_id);

                if (!$product || (isset($product->is_active) && !$product->is_active)) {
                    continue;
                }

                if ($product->stock < 1) {
                    continue;
                }

                $userItem = $userCart->items()
                    ->where('product_id', $guestItem->product_id)
                    ->lockForUpdate()
                    ->first();

                $desiredQuantity = ($userItem ? $userItem->quantity : 0) + $guestItem->quantity;
                $finalQuantity = min($desiredQuantity, $product->stock);

                if ($userItem) {
                    $userItem->update(['quantity' => $finalQuantity]);
                } else {
                    $userCart->items()->create([
                        'product_id' => $guestItem->product_id,
                        'quantity'   => $finalQuantity,
                    ]);
                }
            }

            $guestCart->items()->delete();
            $guestCart->delete();
        });

        $userCart->load('items.product');

        return $this->formatPayload($userCart, null);
    }

    private function formatPayload(Cart $cart, ?string $guestToken): array
    {
        $data = $cart->toArray();

        if ($guestToken) {
            $data['guest_token'] = $guestToken;
        }

        return $data;
    }
}