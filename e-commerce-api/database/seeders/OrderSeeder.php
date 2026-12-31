<?php

namespace Database\Seeders;

use App\Models\Address;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;

class OrderSeeder extends Seeder
{
    public function run(): void
    {
        $ordersData = [
            [
                'id'          => 1,
                'user_email'  => 'selin.yilmaz@example.com',
                'status'      => 'paid',
                'coupon_code' => null,
                'discount'    => 0,
                'shipping'    => 0,
                'items'       => [
                    ['slug' => 'como-formasi', 'qty' => 1, 'price' => 3499.00],
                ],
            ],
            [
                'id'          => 2,
                'user_email'  => 'kerem.demir@example.com',
                'status'      => 'processing',
                'coupon_code' => null,
                'discount'    => 0,
                'shipping'    => 0,
                'items'       => [
                    ['slug' => 'kablosuz-kulaklik', 'qty' => 1, 'price' => 1250.00],
                    ['slug' => 'manyetik-powerbank-10000', 'qty' => 1, 'price' => 1399.00],
                ],
            ],
            [
                'id'          => 3,
                'user_email'  => 'ece.kaya@example.com',
                'status'      => 'pending',
                'coupon_code' => null,
                'discount'    => 0,
                'shipping'    => 0,
                'items'       => [
                    ['slug' => 'akilli-telefon', 'qty' => 1, 'price' => 18500.00],
                ],
            ],
            [
                'id'          => 4,
                'user_email'  => 'mert.arslan@example.com',
                'status'      => 'shipped',
                'coupon_code' => null,
                'discount'    => 0,
                'shipping'    => 0,
                'items'       => [
                    ['slug' => 'antrenman-esofman-ustu', 'qty' => 1, 'price' => 2299.00],
                ],
            ],
            [
                'id'          => 5,
                'user_email'  => 'customer@example.com',
                'status'      => 'delivered',
                'coupon_code' => null,
                'discount'    => 0,
                'shipping'    => 0,
                'items'       => [
                    ['slug' => 'termal-matara-750ml', 'qty' => 2, 'price' => 890.00],
                ],
            ],
            [
                'id'          => 6,
                'user_email'  => 'selin.yilmaz@example.com',
                'status'      => 'cancelled',
                'coupon_code' => null,
                'discount'    => 0,
                'shipping'    => 0,
                'items'       => [
                    ['slug' => 'kablosuz-kulaklik', 'qty' => 1, 'price' => 1250.00],
                ],
            ],
        ];

        $emails = array_values(array_unique(array_column($ordersData, 'user_email')));
        $users = User::whereIn('email', $emails)->get()->keyBy('email');

        $slugs = [];
        foreach ($ordersData as $orderRow) {
            foreach ($orderRow['items'] as $line) {
                $slugs[] = $line['slug'];
            }
        }
        $products = Product::whereIn('slug', array_values(array_unique($slugs)))->get()->keyBy('slug');

        foreach ($ordersData as $o) {
            $user = $users->get($o['user_email']);
            if (!$user) {
                continue;
            }

            $addressId = Address::where('user_id', $user->id)
                ->orderByDesc('is_default')
                ->orderBy('id')
                ->value('id');

            $subtotal = 0;
            foreach ($o['items'] as $line) {
                $subtotal += $line['qty'] * $line['price'];
            }

            $discount = $o['discount'] ?? 0;
            $shipping = $o['shipping'] ?? 0;
            $total = max(0, $subtotal - $discount + $shipping);

            $order = Order::updateOrCreate(
                ['id' => $o['id']],
                [
                    'user_id'         => $user->id,
                    'address_id'      => $addressId,
                    'coupon_code'     => $o['coupon_code'],
                    'subtotal_amount' => $subtotal,
                    'discount_amount' => $discount,
                    'shipping_fee'    => $shipping,
                    'total_amount'    => $total,
                    'status'          => $o['status'],
                ]
            );

            foreach ($o['items'] as $line) {
                $prod = $products->get($line['slug']);
                if (!$prod) {
                    continue;
                }

                OrderItem::updateOrCreate(
                    [
                        'order_id'   => $order->id,
                        'product_id' => $prod->id,
                    ],
                    [
                        'product_name' => $prod->name,
                        'quantity'     => $line['qty'],
                        'unit_price'   => $line['price'],
                    ]
                );
            }
        }
    }
}