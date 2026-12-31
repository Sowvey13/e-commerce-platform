<?php

namespace Database\Seeders;

use App\Models\StorefrontSection;
use Illuminate\Database\Seeder;

class StorefrontSectionSeeder extends Seeder
{
    public function run(): void
    {
        $sections = [
            [
                'section_key' => 'home_featured',
                'title' => 'Ana Sayfa Öne Çıkanlar',
                'limit' => 12,
                'is_active' => true,
                'sort_order' => 1,
                'excluded_product_ids' => [],
            ],
            [
                'section_key' => 'product_detail_related',
                'title' => 'Diğer Ürünlere Göz At',
                'limit' => 12,
                'is_active' => true,
                'sort_order' => 2,
                'excluded_product_ids' => [],
            ],
        ];

        foreach ($sections as $section) {
            StorefrontSection::query()->updateOrCreate(
                ['section_key' => $section['section_key']],
                $section
            );
        }
    }
}