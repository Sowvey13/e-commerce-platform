<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $rootCategories = [
            ['slug' => 'elektronik', 'name' => 'Elektronik'],
            ['slug' => 'forma', 'name' => 'Forma'],
            ['slug' => 'yasam-tarzi', 'name' => 'Yaşam Tarzı'],
        ];

        $categories = [];
        foreach ($rootCategories as $cat) {
            $categories[$cat['slug']] = Category::updateOrCreate(
                ['slug' => $cat['slug']],
                [
                    'name'      => $cat['name'],
                    'parent_id' => null,
                ]
            );
        }

        $childCategories = [
            ['slug' => 'telefon', 'name' => 'Telefon', 'parent' => 'elektronik'],
            ['slug' => 'aksesuar', 'name' => 'Aksesuar', 'parent' => 'elektronik'],
            ['slug' => 'antrenman', 'name' => 'Antrenman', 'parent' => 'forma'],
        ];

        foreach ($childCategories as $cat) {
            $parent = $categories[$cat['parent']] ?? null;
            if (!$parent) {
                continue;
            }

            $categories[$cat['slug']] = Category::updateOrCreate(
                ['slug' => $cat['slug']],
                [
                    'name'      => $cat['name'],
                    'parent_id' => $parent->id,
                ]
            );
        }
    }
}