<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Services\ProductService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class ProductSeeder extends Seeder
{
    public function run(): void
    {
        $categories = Category::whereIn('slug', [
            'telefon',
            'aksesuar',
            'forma',
            'antrenman',
            'yasam-tarzi',
        ])->get()->keyBy('slug');

        $productsData = [
            [
                'slug'           => 'como-formasi',
                'category_slug'  => 'forma',
                'name'           => 'Como Forması',
                'description'    => 'Como 1907 kulübünün klasik mavi tonlarını modern kesimle buluşturan sezonluk iç saha forması.',
                'price'          => 5000.00,
                'discount_price' => 3499.00,
                'stock'          => 40,
                'images'         => [
                    '/images/forma/como-26-27-kit.jpeg',
                    '/images/forma/NicoPaz2.jpeg',
                    '/images/forma/NicoPaz.jpeg',
                ],
                'variants'       => [
                    ['sku' => 'COMO-S',  'name' => 'S Beden',  'stock' => 8,  'price' => 3499.00],
                    ['sku' => 'COMO-M',  'name' => 'M Beden',  'stock' => 14, 'price' => 3499.00],
                    ['sku' => 'COMO-L',  'name' => 'L Beden',  'stock' => 12, 'price' => 3499.00],
                    ['sku' => 'COMO-XL', 'name' => 'XL Beden', 'stock' => 6,  'price' => 3499.00],
                ],
                'is_active'      => true,
                'is_featured'    => true,
                'featured_order' => 1,
            ],
            [
                'slug'           => 'akilli-telefon',
                'category_slug'  => 'telefon',
                'name'           => 'Akıllı Telefon',
                'description'    => '128 GB depolama alanına sahip, akıcı ekran performansı ve dengeli batarya ömrü sunan akıllı telefon.',
                'price'          => 18500.00,
                'discount_price' => null,
                'stock'          => 30,
                'images'         => [
                    '/images/akilliTelefon/akilli-telefon2.jpeg',
                    '/images/akilliTelefon/akilli-telefon3.jpeg',
                    '/images/akilliTelefon/akilli-telefon4.jpeg',
                ],
                'variants'       => [
                    ['sku' => 'TEL-BLK-128', 'name' => 'Gece Siyahı / 128 GB', 'stock' => 14, 'price' => 18500.00],
                    ['sku' => 'TEL-BLU-256', 'name' => 'Gece Mavisi / 256 GB', 'stock' => 10, 'price' => 20500.00],
                    ['sku' => 'TEL-SLV-256', 'name' => 'Titanyum Gri / 256 GB', 'stock' => 6,  'price' => 20500.00],
                ],
                'is_active'      => true,
                'is_featured'    => true,
                'featured_order' => 2,
            ],
            [
                'slug'           => 'kablosuz-kulaklik',
                'category_slug'  => 'aksesuar',
                'name'           => 'Kablosuz Kulaklık',
                'description'    => 'Kararlı kablosuz bağlantı, kompakt şarj kutusu ve günlük kullanımda konforlu uyum sunan kablosuz kulaklık.',
                'price'          => 1250.00,
                'discount_price' => null,
                'stock'          => 30,
                'images'         => [
                    '/images/kablosuz-kulaklik/kablosuz-kulaklik-2.jpeg',
                    '/images/kablosuz-kulaklik/kablosuz-kulaklik.jpeg',
                    '/images/kablosuz-kulaklik/kablosuzKulaklik3.jpeg',
                    '/images/kablosuz-kulaklik/kulaklik2.jpeg',
                ],
                'variants'       => [
                    ['sku' => 'KUL-BLK', 'name' => 'Mat Siyah',    'stock' => 15, 'price' => 1250.00],
                    ['sku' => 'KUL-WHT', 'name' => 'Klasik Beyaz', 'stock' => 9,  'price' => 1250.00],
                    ['sku' => 'KUL-NVY', 'name' => 'Lacivert',     'stock' => 6,  'price' => 1350.00],
                ],
                'is_active'      => true,
                'is_featured'    => true,
                'featured_order' => 3,
            ],
            [
                'slug'           => 'manyetik-powerbank-10000',
                'category_slug'  => 'aksesuar',
                'name'           => 'Manyetik Powerbank 10000 mAh',
                'description'    => 'USB-C hızlı şarj destekli, ince kasalı taşınabilir güç kaynağı.',
                'price'          => 1650.00,
                'discount_price' => 1399.00,
                'stock'          => 4,
                'images'         => [
                    '/images/powerbank/gorsel1.jpeg',
                ],
                'is_active'      => true,
                'is_featured'    => false,
                'featured_order' => null,
            ],
            [
                'slug'           => 'antrenman-esofman-ustu',
                'category_slug'  => 'antrenman',
                'name'           => 'Antrenman Eşofman Üstü',
                'description'    => 'Hafif dokuma kumaşlı, fermuarlı yan cepli sezonluk antrenman üstü.',
                'price'          => 2800.00,
                'discount_price' => 2299.00,
                'stock'          => 6,
                'images'         => [
                    '/images/esofman/gorsel1.jpeg',
                ],
                'is_active'      => true,
                'is_featured'    => false,
                'featured_order' => null,
            ],
            [
                'slug'           => 'termal-matara-750ml',
                'category_slug'  => 'yasam-tarzi',
                'name'           => 'Paslanmaz Matara 750 ml',
                'description'    => 'Çift duvarlı yalıtımlı, sızdırmaz kapaklı spor ve günlük matara.',
                'price'          => 890.00,
                'discount_price' => null,
                'stock'          => 3,
                'images'         => [
                    '/images/matara/gorsel1.jpeg',
                ],
                'is_active'      => true,
                'is_featured'    => false,
                'featured_order' => null,
            ],
        ];

        foreach ($productsData as $p) {
            $this->deduplicateProduct($p['name'], $p['slug']);
        }

        $hasVariantsTable = Schema::hasTable('product_variants');
        $hasFeaturedColumn = Schema::hasColumn('products', 'is_featured');
        $hasFeaturedOrderColumn = Schema::hasColumn('products', 'featured_order');
        $seededProducts = [];

        foreach ($productsData as $p) {
            $category = $categories->get($p['category_slug']);
            if (! $category) {
                continue;
            }

            $variants = $p['variants'] ?? [];
            $totalStock = ! empty($variants)
                ? array_sum(array_column($variants, 'stock'))
                : $p['stock'];

            $values = [
                'category_id'    => $category->id,
                'name'           => $p['name'],
                'description'    => $p['description'],
                'price'          => $p['price'],
                'discount_price' => $p['discount_price'],
                'stock'          => $totalStock,
                'images'         => $p['images'],
                'is_active'      => $p['is_active'],
            ];

            if ($hasFeaturedColumn) {
                $values['is_featured'] = (bool) ($p['is_featured'] ?? false);
            }

            if ($hasFeaturedOrderColumn) {
                $values['featured_order'] = $p['featured_order'] ?? null;
            }

            $product = Product::updateOrCreate(
                ['slug' => $p['slug']],
                $values
            );

            $seededProducts[$p['slug']] = $product;

            if (! empty($variants) && $hasVariantsTable) {
                $skus = array_column($variants, 'sku');
                DB::table('product_variants')
                    ->whereIn('sku', $skus)
                    ->where('product_id', '!=', $product->id)
                    ->delete();

                foreach ($variants as $v) {
                    DB::table('product_variants')->updateOrInsert(
                        ['sku' => $v['sku']],
                        [
                            'product_id' => $product->id,
                            'name'       => $v['name'],
                            'stock'      => $v['stock'],
                            'price'      => $v['price'],
                            'is_active'  => 1,
                            'updated_at' => now(),
                            'created_at' => now(),
                        ]
                    );
                }
            }
        }

        foreach ($productsData as $p) {
            $this->deduplicateProduct($p['name'], $p['slug'], $seededProducts[$p['slug']] ?? null);
        }

        if (app()->bound(ProductService::class)) {
            app(ProductService::class)->clearProductListCache();
        }
    }

    private function deduplicateProduct(string $name, string $canonicalSlug, ?Product $preferred = null): void
    {
        $candidates = Product::where('slug', $canonicalSlug)
            ->orWhere('name', $name)
            ->orderBy('id')
            ->get();

        if ($candidates->count() <= 1) {
            return;
        }

        $keep = $preferred
            ?? $candidates->firstWhere('slug', $canonicalSlug)
            ?? $candidates->first();

        $dropIds = $candidates->where('id', '!=', $keep->id)->pluck('id');
        if ($dropIds->isEmpty()) {
            return;
        }

        DB::table('order_items')
            ->whereIn('product_id', $dropIds)
            ->update(['product_id' => $keep->id]);

        DB::table('product_reviews')
            ->whereIn('product_id', $dropIds)
            ->delete();

        if (Schema::hasTable('favorites')) {
            DB::table('favorites')->whereIn('product_id', $dropIds)->delete();
        }
        if (Schema::hasTable('cart_items')) {
            DB::table('cart_items')->whereIn('product_id', $dropIds)->delete();
        }
        if (Schema::hasTable('product_variants')) {
            DB::table('product_variants')->whereIn('product_id', $dropIds)->delete();
        }

        Product::whereIn('id', $dropIds)->delete();
        $keep->update(['slug' => $canonicalSlug]);
    }
}