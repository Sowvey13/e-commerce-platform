<?php

namespace Database\Seeders;

use App\Models\Page;
use Illuminate\Database\Seeder;

class StaticPageSeeder extends Seeder
{
    public function run(): void
    {
        $pagesData = [
            [
                'slug'      => 'kvkk',
                'title'     => 'Kişisel Verilerin Korunması Kanunu (KVKK) Aydınlatma Metni',
                'content'   => '6698 sayılı KVKK kapsamında kişisel verileriniz işlenmekte ve korunmaktadır.',
                'is_active' => true,
            ],
            [
                'slug'      => 'gizlilik-politikasi',
                'title'     => 'Gizlilik Politikası',
                'content'   => 'Hesap, sepet ve sipariş bilgileriniz yetkisiz erişimlere karşı korunur.',
                'is_active' => true,
            ],
            [
                'slug'      => 'mesafeli-satis-sozlesmesi',
                'title'     => 'Mesafeli Satış Sözleşmesi',
                'content'   => 'Elektronik ortamda verilen siparişlerin teslimat ve cayma koşullarını düzenler.',
                'is_active' => true,
            ],
            [
                'slug'      => 'iade-ve-degisim',
                'title'     => 'İade ve Değişim Koşulları',
                'content'   => 'Kullanılmamış ve etiketli ürünlerde 14 gün içinde iade/değişim imkânı sunulur.',
                'is_active' => true,
            ],
            [
                'slug'      => 'kargo-bilgileri',
                'title'     => 'Kargo ve Teslimat Bilgileri',
                'content'   => 'Siparişler onay sonrası anlaşmalı kargo firmalarıyla 1-3 iş gününde çıkış yapar.',
                'is_active' => true,
            ],
        ];

        foreach ($pagesData as $page) {
            Page::updateOrCreate(
                ['slug' => $page['slug']],
                $page
            );
        }
    }
}