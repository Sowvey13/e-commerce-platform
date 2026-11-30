<?php

namespace App\Services;

use App\Http\Resources\CategoryResource;
use App\Models\Category;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class CategoryService
{
    private const CACHE_KEY = 'categories:all';

    public function list(Request $request): array
    {
        return Cache::remember(self::CACHE_KEY, now()->addMinutes(10), function () use ($request) {
            $models = Category::with('parent', 'children')->get();

            return CategoryResource::collection($models)->resolve($request);
        });
    }

    public function findOrFail(int|string $id): Category
    {
        $category = Category::with('parent', 'children')->find($id);

        if (!$category) {
            throw new ModelNotFoundException('Kategori bulunamadı.');
        }

        return $category;
    }

    public function create(array $data): Category
    {
        $data['slug'] = $this->generateUniqueSlug($data['name']);

        $category = Category::create($data);
        Cache::forget(self::CACHE_KEY);

        return $category->load('parent', 'children');
    }

    public function update(int|string $id, array $data): Category
    {
        $category = $this->findOrFail($id);

        if (array_key_exists('parent_id', $data) && $data['parent_id'] !== null) {
            $targetParentId = (int) $data['parent_id'];
            $forbiddenIds = [(int) $category->id, ...$this->getDescendantIds((int) $category->id)];

            if (in_array($targetParentId, $forbiddenIds, true)) {
                throw new \InvalidArgumentException('Kategori kendisine veya kendi alt kategorisine üst kategori olarak atanamaz.');
            }
        }

        if (isset($data['name'])) {
            $data['slug'] = $this->generateUniqueSlug($data['name']);
        }

        $category->update($data);
        Cache::forget(self::CACHE_KEY);

        return $category->fresh(['parent', 'children']);
    }

    public function delete(int|string $id): void
    {
        $category = $this->findOrFail($id);
        $category->delete();
        Cache::forget(self::CACHE_KEY);
    }

    public function getDescendantIds(int $categoryId): array
    {
        $ids = [];
        $queue = Category::where('parent_id', $categoryId)->pluck('id')->all();

        while (!empty($queue)) {
            $currentId = array_shift($queue);

            if (in_array($currentId, $ids, true)) {
                continue;
            }

            $ids[] = $currentId;

            $childIds = Category::where('parent_id', $currentId)->pluck('id')->all();
            foreach ($childIds as $childId) {
                if (!in_array($childId, $ids, true)) {
                    $queue[] = $childId;
                }
            }
        }

        return $ids;
    }

    private function generateUniqueSlug(string $name): string
    {
        return Str::slug($name) . '-' . Str::random(5);
    }
}