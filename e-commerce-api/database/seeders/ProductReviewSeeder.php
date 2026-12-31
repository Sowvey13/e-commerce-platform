<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\ProductReview;
use App\Models\User;
use Illuminate\Database\Seeder;

class ProductReviewSeeder extends Seeder
{
    public function run(): void
    {
        $reviewsData = [
            [
                'slug'    => 'akilli-telefon',
                'email'   => 'ece.kaya@example.com',
                'rating'  => 5,
                'comment' => 'Ekran akıcılığı ve batarya performansı beklentimi karşıladı.',
            ],
            [
                'slug'    => 'kablosuz-kulaklik',
                'email'   => 'kerem.demir@example.com',
                'rating'  => 4,
                'comment' => 'Kutu boyutu kompakt, günlük kullanımda rahat.',
            ],
            [
                'slug'    => 'como-formasi',
                'email'   => 'selin.yilmaz@example.com',
                'rating'  => 5,
                'comment' => 'Kumaş dokusu ve arma detayı çok başarılı.',
            ],
            [
                'slug'    => 'manyetik-powerbank-10000',
                'email'   => 'kerem.demir@example.com',
                'rating'  => 4,
                'comment' => 'İnce yapısı sayesinde çantada yer kaplamıyor.',
            ],
            [
                'slug'    => 'antrenman-esofman-ustu',
                'email'   => 'mert.arslan@example.com',
                'rating'  => 5,
                'comment' => 'Kalıbı tam oturdu, antrenmanda sıkmıyor.',
            ],
        ];

        $products = Product::whereIn('slug', array_column($reviewsData, 'slug'))
            ->get()
            ->keyBy('slug');

        $users = User::whereIn('email', array_column($reviewsData, 'email'))
            ->get()
            ->keyBy('email');

        foreach ($reviewsData as $rv) {
            $product = $products->get($rv['slug']);
            $user = $users->get($rv['email']);
            if (!$product || !$user) {
                continue;
            }

            ProductReview::updateOrCreate(
                [
                    'product_id' => $product->id,
                    'user_id'    => $user->id,
                ],
                [
                    'rating'  => $rv['rating'],
                    'comment' => $rv['comment'],
                ]
            );
        }
    }
}