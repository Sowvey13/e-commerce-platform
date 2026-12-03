<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\ProductReview;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;

class ProductReviewSeeder extends Seeder
{
    public function run(): void
    {
        $reviewers = [
            $this->ensureVerifiedCustomer('Müşteri Kullanıcı', 'customer@example.com'),
            $this->ensureVerifiedCustomer('Selin Yılmaz', 'selin.yilmaz@example.com'),
            $this->ensureVerifiedCustomer('Kerem Demir', 'kerem.demir@example.com'),
            $this->ensureVerifiedCustomer('Ece Kaya', 'ece.kaya@example.com'),
        ];

        $reviewsByPrefix = [
            'akilli-telefon' => [
                [
                    'rating'  => 5,
                    'comment' => 'Akıcılığı ve ekran kalitesi günlük kullanımda fazlasıyla yeterli, fiyatına göre gayet dengeli.',
                ],
                [
                    'rating'  => 4,
                    'comment' => '128 GB depolama şimdilik rahat yetiyor, batarya performansı beklentimi karşıladı.',
                ],
                [
                    'rating'  => 5,
                    'comment' => 'Kargo hızlı geldi, kasa yapısı ele iyi oturuyor.',
                ],
            ],
            'kablosuz-kulaklik' => [
                [
                    'rating'  => 5,
                    'comment' => 'Bağlantı kopması yaşamadım, uzun kullanımda kulağı yormayan rahat bir yapısı var.',
                ],
                [
                    'rating'  => 4,
                    'comment' => 'Ses netliği güzel, günlük yürüyüş ve çalışırken pratik oluyor.',
                ],
                [
                    'rating'  => 4,
                    'comment' => 'Şarj kutusu kompakt, fiyat performans açısından başarılı.',
                ],
            ],
            'como-formasi' => [
                [
                    'rating'  => 5,
                    'comment' => 'Sırf Nico Paz\'ın hatrına aldım ama kumaşı ve arma detayı da beklediğimden çok daha kaliteli çıktı.',
                ],
                [
                    'rating'  => 5,
                    'comment' => 'Kumaş dokusu ve arma detayı çok temiz duruyor, kalıbı tam istediğim gibi.',
                ],
                [
                    'rating'  => 4,
                    'comment' => 'Dikişleri düzgün, beden seçimi doğru yapıldığında gayet oturuyor.',
                ],
            ],
        ];

        $products = Product::all();

        foreach ($products as $product) {
            $productReviews = null;

            foreach ($reviewsByPrefix as $prefix => $items) {
                if (str_starts_with((string) $product->slug, $prefix)) {
                    $productReviews = $items;
                    break;
                }
            }

            $productReviews ??= [
                [
                    'rating'  => 5,
                    'comment' => 'Ürün açıklamasıyla uyumlu, sorunsuz elime ulaştı.',
                ],
                [
                    'rating'  => 4,
                    'comment' => 'Malzeme kalitesi ve genel performansı gayet iyi.',
                ],
            ];

            foreach ($productReviews as $index => $reviewData) {
                $reviewer = $reviewers[$index % count($reviewers)];

                ProductReview::updateOrCreate(
                    [
                        'product_id' => $product->id,
                        'user_id'    => $reviewer->id,
                    ],
                    [
                        'rating'  => $reviewData['rating'],
                        'comment' => $reviewData['comment'],
                    ]
                );
            }
        }
    }

    private function ensureVerifiedCustomer(string $name, string $email): User
    {
        $user = User::where('email', $email)->first();

        if (!$user) {
            $user = new User();
            $user->email = $email;
            $user->password = Hash::make('123456');
        }

        $user->name = $name;
        $user->role = $user->role ?: 'customer';
        $user->email_verified_at = $user->email_verified_at ?? Carbon::now();
        $user->save();

        return $user;
    }
}