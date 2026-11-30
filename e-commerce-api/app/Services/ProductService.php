<?php

namespace App\Services;

use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class ProductService
{
    private const LIST_KEYS_CACHE_KEY = 'products:list:keys';

    public function list(array $filters): array
    {
        $normalized = $filters;
        ksort($normalized);
        $cacheKey = 'products:list:' . md5(json_encode($normalized));

        $payload = Cache::remember($cacheKey, now()->addMinutes(5), function () use ($filters) {
            $paginator = $this->buildQuery($filters)->latest()->paginate(10);

            return [
                'items' => ProductResource::collection(collect($paginator->items()))->resolve(),
                'meta'  => $this->paginationMeta($paginator),
            ];
        });

        $this->trackListCacheKey($cacheKey);

        return $payload;
    }

    public function findOrFail(int|string $id): Product
    {
        $product = Product::with('category')->find($id);

        if (!$product) {
            throw new ModelNotFoundException('Ürün bulunamadı.');
        }

        return $product;
    }

    public function create(array $data): Product
    {
        $data['slug'] = $this->generateUniqueSlug($data['name']);

        $product = Product::create($data);
        $this->clearProductListCache();

        return $product->load('category');
    }

    public function update(int|string $id, array $data): Product
    {
        $product = $this->findOrFail($id);

        if (isset($data['name'])) {
            $data['slug'] = $this->generateUniqueSlug($data['name']);
        }

        $product->update($data);
        $this->clearProductListCache();

        return $product->fresh(['category']);
    }

    public function delete(int|string $id): void
    {
        $product = $this->findOrFail($id);
        $product->delete();
        $this->clearProductListCache();
    }

    private function buildQuery(array $filters)
    {
        $query = Product::with('category');

        if (!empty($filters['category_id'])) {
            $query->where('category_id', (int) $filters['category_id']);
        }

        if (!empty($filters['search'])) {
            $search = trim((string) $filters['search']);
            $query->where('name', 'like', '%' . $search . '%');
        }

        return $query;
    }

    private function generateUniqueSlug(string $name): string
    {
        return Str::slug($name) . '-' . Str::random(5);
    }

    private function paginationMeta(LengthAwarePaginator $paginator): array
    {
        return [
            'current_page' => $paginator->currentPage(),
            'last_page'    => $paginator->lastPage(),
            'per_page'     => $paginator->perPage(),
            'total'        => $paginator->total(),
        ];
    }

    private function trackListCacheKey(string $key): void
    {
        $keys = Cache::get(self::LIST_KEYS_CACHE_KEY, []);

        if (!in_array($key, $keys, true)) {
            $keys[] = $key;
            Cache::put(self::LIST_KEYS_CACHE_KEY, $keys, now()->addHours(24));
        }
    }

    private function clearProductListCache(): void
    {
        $keys = Cache::get(self::LIST_KEYS_CACHE_KEY, []);

        foreach ($keys as $key) {
            Cache::forget($key);
        }

        Cache::forget(self::LIST_KEYS_CACHE_KEY);
    }
}