<?php

namespace Database\Seeders;

use App\Models\Page;
use Illuminate\Database\Seeder;

class StaticPageSeeder extends Seeder
{
    public function run(): void
    {
        $pages = [
            [
                'slug'      => 'kvkk',
                'title'     => 'Kişisel Verilerin Korunması Kanunu (KVKK) Aydınlatma Metni',
                'content'   => '6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında; üyelik, sipariş, teslimat ve müşteri destek süreçlerinizde paylaştığınız kişisel verileriniz hukuka ve dürüstlük kurallarına uygun olarak işlenmekte, saklanmakta ve ilgili mevzuat çerçevesinde korunmaktadır.',
                'is_active' => true,
            ],
            [
                'slug'      => 'gizlilik-politikasi',
                'title'     => 'Gizlilik Politikası',
                'content'   => 'Platformumuz üzerinden gerçekleştirdiğiniz ziyaret ve alışveriş işlemlerinde gizliliğiniz esastır. Hesap, sepet ve sipariş bilgileriniz yetkisiz erişimlere karşı korunur; üçüncü taraflarla yalnızca yasal yükümlülükler veya hizmet sağlayıcı gereklilikleri doğrultusunda paylaşılır.',
                'is_active' => true,
            ],
            [
                'slug'      => 'mesafeli-satis-sozlesmesi',
                'title'     => 'Mesafeli Satış Sözleşmesi',
                'content'   => 'İşbu Mesafeli Satış Sözleşmesi, alıcının elektronik ortamda sipariş verdiği ürünün nitelikleri, satış fiyatı, ödeme ve teslimat koşulları ile cayma hakkına ilişkin tarafların hak ve yükümlülüklerini düzenler.',
                'is_active' => true,
            ],
        ];

        foreach ($pages as $page) {
            Page::updateOrCreate(
                ['slug' => $page['slug']],
                [
                    'title'     => $page['title'],
                    'content'   => $page['content'],
                    'is_active' => $page['is_active'],
                ]
            );
        }
    }
}