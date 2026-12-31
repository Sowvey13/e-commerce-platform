<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            UserSeeder::class,
            CategorySeeder::class,
            ProductSeeder::class,
            StorefrontSectionSeeder::class,
            BannerSeeder::class,
            CouponSeeder::class,
            PostSeeder::class,
            StaticPageSeeder::class,
            ProductReviewSeeder::class,
            AddressSeeder::class,
            OrderSeeder::class,
        ]);
    }
}