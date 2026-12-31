<?php

namespace Database\Seeders;

use App\Models\Post;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;

class PostSeeder extends Seeder
{
    public function run(): void
    {
        $authorId = User::where('email', 'admin@example.com')->value('id');

        $productIds = Product::whereIn('slug', [
            'como-formasi',
            'akilli-telefon',
            'manyetik-powerbank-10000',
            'antrenman-esofman-ustu',
        ])->pluck('id', 'slug');

        $postsData = [
            [
                'slug'         => 'como-1907-forma-ve-sezon-rehberi',
                'title'        => 'Como 1907 Forma ve Sezon Rehberi',
                'excerpt'      => 'Sezonluk forma dokusu, beden seçimi ve stok durumu hakkında kısa rehber.',
                'content'      => 'Nefes alabilen mikro dokuma kumaş ve beden seçimi önerileri.',
                'cover_image'  => '/images/forma/como-26-27-kit.jpeg',
                'product_id'   => $productIds->get('como-formasi'),
                'status'       => 'published',
                'published_at' => now()->subDays(5),
            ],
            [
                'slug'         => 'hizli-alisveris-sepet-ve-kupon-ipuclari',
                'title'        => 'Sepet, Kupon ve Kargo Avantajları',
                'excerpt'      => 'Sepet kuponlarını nasıl kullanabileceğini ve sipariş takibini incele.',
                'content'      => 'Minimum sepet tutarına göre kupon uygulama adımları.',
                'cover_image'  => '/images/banner/banner.jpeg',
                'product_id'   => null,
                'status'       => 'published',
                'published_at' => now()->subDays(4),
            ],
            [
                'slug'         => 'yeni-sezon-urun-vitrin-guncellemeleri',
                'title'        => 'Yeni Sezon Vitrin ve Ürün Güncellemeleri',
                'excerpt'      => 'Vitrin filtreleme, favori listesi ve ürün detay sayfasındaki yenilikler yayında.',
                'content'      => 'Yeni sezon koleksiyonlarımız ve güncellenen detay sayfaları.',
                'cover_image'  => '/images/akilliTelefon/akilli-telefon2.jpeg',
                'product_id'   => $productIds->get('akilli-telefon'),
                'status'       => 'published',
                'published_at' => now()->subDays(3),
            ],
            [
                'slug'         => 'sarj-ve-batarya-bakim-rehberi',
                'title'        => 'Telefon ve Powerbank Batarya Bakım Rehberi',
                'excerpt'      => 'Batarya sağlığını korumak için günlük şarj alışkanlıkları.',
                'content'      => 'Aşırı ısıdan kaçınma ve hızlı şarj kullanım ipuçları.',
                'cover_image'  => '/images/kablosuz-kulaklik/kablosuz-kulaklik-2.jpeg',
                'product_id'   => $productIds->get('manyetik-powerbank-10000'),
                'status'       => 'draft',
                'published_at' => null,
            ],
            [
                'slug'         => 'antrenman-ekipmani-secimi',
                'title'        => 'Antrenman Ekipmanı Seçimi',
                'excerpt'      => 'Salon ve açık alan antrenmanları için doğru kumaş ve matara tercihi.',
                'content'      => 'Ter tutmayan katmanlar ve günlük hidrasyon önerileri.',
                'cover_image'  => '/images/esofman/gorsel1.jpeg',
                'product_id'   => $productIds->get('antrenman-esofman-ustu'),
                'status'       => 'published',
                'published_at' => now()->subDays(1),
            ],
        ];

        foreach ($postsData as $post) {
            Post::updateOrCreate(
                ['slug' => $post['slug']],
                [
                    'author_id'    => $authorId,
                    'product_id'   => $post['product_id'],
                    'title'        => $post['title'],
                    'excerpt'      => $post['excerpt'],
                    'content'      => $post['content'],
                    'cover_image'  => $post['cover_image'],
                    'status'       => $post['status'],
                    'published_at' => $post['published_at'],
                ]
            );
        }
    }
}