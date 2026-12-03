<?php

namespace Database\Seeders;

use App\Models\Banner;
use Illuminate\Database\Seeder;

class BannerSeeder extends Seeder
{
    public function run(): void
    {
        Banner::updateOrCreate(
            [
                'position'  => 'hero',
                'image_url' => '/images/banner/banner.jpeg',
            ],
            [
                'title'      => null,
                'link_url'   => null,
                'sort_order' => 0,
                'is_active'  => true,
            ]
        );
    }
}