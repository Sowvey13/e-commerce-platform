<?php

namespace Database\Seeders;

use App\Models\Post;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class PostSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::where('email', 'admin@example.com')->first();
        $authorId = $admin?->id;

        $posts = [
            [
                'slug'         => 'como-1907-forma-ve-sezon-rehberi',
                'title'        => 'Como 1907 Forma ve Sezon Rehberi',
                'excerpt'      => 'Sezonluk forma dokusu, beden seçimi ve mağazamızdaki güncel stok durumu hakkında kısa rehber.',
                'content'      => "Como 1907 sezonluk formaları, hafif nefes alabilen kumaş yapısı ve sade çizgileriyle hem saha içi antrenmanlarda hem günlük kombinlerde rahat kullanım sunar.\n\nBeden seçerken katmanlı giyim veya günlük rahat kalıp tercihine göre ölçü tablosunu dikkate alabilir, stok yenilemelerinden anında haberdar olmak için ürünü favorilerine ekleyebilirsin.",
                'cover_image'  => '/images/forma/NicoPaz.jpeg',
                'status'       => 'published',
                'published_at' => Carbon::now()->subDays(2),
            ],
            [
                'slug'         => 'hizli-alisveris-sepet-ve-kupon-ipuclari',
                'title'        => 'Sepet, Kupon ve Kargo Avantajları',
                'excerpt'      => 'Sepet kuponlarını nasıl kullanabileceğini, ücretsiz kargo limitini ve sipariş takibini tek bakışta incele.',
                'content'      => "Sepet ekranında geçerli indirim kodunu girerek sipariş tutarına anında indirim uygulayabilirsin.\n\nBelirlenen tutarın üzerindeki siparişlerde kargo ücretsiz olarak hesaplanır. Siparişini tamamladıktan sonra Siparişlerim sayfasından ödeme veya iptal adımlarını kolayca yönetebilirsin.",
                'cover_image'  => null,
                'status'       => 'published',
                'published_at' => Carbon::now()->subDay(),
            ],
            [
                'slug'         => 'yeni-sezon-urun-vitrin-guncellemeleri',
                'title'        => 'Yeni Sezon Vitrin ve Ürün Güncellemeleri',
                'excerpt'      => 'Vitrin filtreleme, favori listesi ve ürün detay sayfasındaki yenilikler yayında.',
                'content'      => "Mağaza vitrininde kategori, fiyat aralığı, stok durumu ve sıralama seçenekleriyle aradığın ürüne çok daha hızlı ulaşabilirsin.\n\nBeğendiğin ürünleri favorilerine kaydedebilir, dilediğin zaman tek tıkla sepetine taşıyabilirsin.",
                'cover_image'  => null,
                'status'       => 'published',
                'published_at' => Carbon::now(),
            ],
        ];

        foreach ($posts as $postData) {
            Post::updateOrCreate(
                ['slug' => $postData['slug']],
                array_merge($postData, ['author_id' => $authorId])
            );
        }
    }
}