<?php

namespace Database\Seeders;

use App\Models\Coupon;
use Illuminate\Database\Seeder;

class CouponSeeder extends Seeder
{
    public function run(): void
    {
        $couponsData = [
            [
                'code'             => 'HOSGELDIN20',
                'type'             => 'percent',
                'value'            => 20,
                'min_order_amount' => 1000,
                'max_uses'         => 50,
                'used_count'       => 0,
                'expires_at'       => null,
                'is_active'        => true,
            ],
            [
                'code'             => 'KLE10',
                'type'             => 'percent',
                'value'            => 10,
                'min_order_amount' => 1000,
                'max_uses'         => 100,
                'used_count'       => 0,
                'expires_at'       => null,
                'is_active'        => true,
            ],
            [
                'code'             => 'FORMA500',
                'type'             => 'fixed',
                'value'            => 500,
                'min_order_amount' => 3000,
                'max_uses'         => 30,
                'used_count'       => 0,
                'expires_at'       => null,
                'is_active'        => true,
            ],
            [
                'code'             => 'TEKNOLOJI250',
                'type'             => 'fixed',
                'value'            => 250,
                'min_order_amount' => 2500,
                'max_uses'         => 40,
                'used_count'       => 0,
                'expires_at'       => null,
                'is_active'        => true,
            ],
            [
                'code'             => 'SEZON25',
                'type'             => 'percent',
                'value'            => 25,
                'min_order_amount' => 5000,
                'max_uses'         => 10,
                'used_count'       => 0,
                'expires_at'       => null,
                'is_active'        => false,
            ],
        ];

        foreach ($couponsData as $coupon) {
            Coupon::updateOrCreate(
                ['code' => $coupon['code']],
                $coupon
            );
        }
    }
}