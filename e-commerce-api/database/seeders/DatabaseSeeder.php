<?php

namespace Database\Seeders;

use App\Models\Address;
use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::updateOrCreate(
            ['email' => 'admin@example.com'],
            [
                'name'     => 'Admin Kullanıcı',
                'password' => Hash::make('123456'),
                'role'     => 'admin',
            ]
        );

        $customer = User::updateOrCreate(
            ['email' => 'customer@example.com'],
            [
                'name'     => 'Müşteri Kullanıcı',
                'password' => Hash::make('123456'),
                'role'     => 'customer',
            ]
        );

        Address::updateOrCreate(
            [
                'user_id' => $customer->id,
                'title'   => 'Ev',
            ],
            [
                'address_line' => 'Örnek Mah. Cumhuriyet Cad. No:10 Daire:2',
                'district'     => 'Kadıköy',
                'city'         => 'İstanbul',
                'postal_code'  => '34710',
                'is_default'   => true,
            ]
        );

        $electronics = Category::updateOrCreate(
            ['slug' => 'elektronik'],
            [
                'name'      => 'Elektronik',
                'parent_id' => null,
            ]
        );

        $phones = Category::updateOrCreate(
            ['slug' => 'telefon'],
            [
                'name'      => 'Telefon',
                'parent_id' => $electronics->id,
            ]
        );

        $jerseys = Category::updateOrCreate(
            ['slug' => 'forma'],
            [
                'name'      => 'Forma',
                'parent_id' => null,
            ]
        );

        Product::updateOrCreate(
            ['slug' => 'akilli-telefon'],
            [
                'category_id'    => $phones->id,
                'name'           => 'Akıllı Telefon',
                'description'    => '128 GB depolama alanına sahip, akıcı ekran performansı ve dengeli batarya ömrü sunan akıllı telefon.',
                'price'          => 18500.00,
                'discount_price' => null,
                'stock'          => 15,
                'images'         => [
                    '/images/akilliTelefon/akilli-telefon2.jpeg',
                    '/images/akilliTelefon/akilli-telefon3.jpeg',
                    '/images/akilliTelefon/akilli-telefon4.jpeg',
                ],
                'is_active'      => true,
            ]
        );

        Product::updateOrCreate(
            ['slug' => 'kablosuz-kulaklik'],
            [
                'category_id'    => $electronics->id,
                'name'           => 'Kablosuz Kulaklık',
                'description'    => 'Kararlı kablosuz bağlantı, kompakt şarj kutusu ve günlük kullanımda konforlu uyum sunan kablosuz kulaklık.',
                'price'          => 1250.00,
                'discount_price' => null,
                'stock'          => 30,
                'images'         => [
                    '/images/kablosuz-kulaklik/kablosuz-kulaklik-2.jpeg',
                    '/images/kablosuz-kulaklik/kulaklik2.jpeg',
                    '/images/kablosuz-kulaklik/kablosuzKulaklik3.jpeg',
                ],
                'is_active'      => true,
            ]
        );

        Product::updateOrCreate(
            ['slug' => 'como-formasi'],
            [
                'category_id'    => $jerseys->id,
                'name'           => 'Como Forması',
                'description'    => 'Como 1907 kulübünün klasik mavi tonlarını modern kesimle buluşturan sezonluk iç saha forması. Nefes alabilen ter tutmayan mikro dokuma kumaşı sayesinde hem halı saha ve antrenmanlarda hem de günlük sokak stilinde hafif ve konforlu bir kullanım sunar. Göğüs kısmında yüksek çözünürlüklü dokuma kulüp arması, yaka ve manşetlerde ise dayanıklı ribana detayları yer alır.',
                'price'          => 5000.00,
                'discount_price' => 3499.00,
                'stock'          => 40,
                'images'         => [
                    '/images/forma/como-26:27-kit.jpeg',
                    '/images/forma/NicoPaz.jpeg',
                    '/images/forma/NicoPaz2.jpeg',
                ],
                'is_active'      => true,
            ]
        );

        $this->call([
            StaticPageSeeder::class,
            CouponSeeder::class,
            PostSeeder::class,
            ProductReviewSeeder::class,
            BannerSeeder::class,
        ]);
    }
}