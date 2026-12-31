<?php

namespace Database\Seeders;

use App\Models\Banner;
use Illuminate\Database\Seeder;

class BannerSeeder extends Seeder
{
    public function run(): void
    {
        $heroUrls = [
            '/images/banner/banner.jpeg',
            '/images/banner/banner2.jpeg',
        ];

        Banner::whereNotIn('image_url', $heroUrls)->delete();

        $bannersData = [
            [
                'title'      => null,
                'subtitle'   => null,
                'image_url'  => '/images/banner/banner.jpeg',
                'image_path' => null,
                'link_url'   => '/products',
                'position'   => 'hero',
                'sort_order' => 0,
                'is_active'  => true,
                'status'     => 'active',
                'starts_at'  => null,
                'ends_at'    => null,
            ],
            [
                'title'      => null,
                'subtitle'   => null,
                'image_url'  => '/images/banner/banner2.jpeg',
                'image_path' => null,
                'link_url'   => '/products/1',
                'position'   => 'hero',
                'sort_order' => 1,
                'is_active'  => true,
                'status'     => 'active',
                'starts_at'  => null,
                'ends_at'    => null,
            ],
        ];

        foreach ($bannersData as $banner) {
            Banner::updateOrCreate(
                ['image_url' => $banner['image_url']],
                $banner
            );
        }
    }
}