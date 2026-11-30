<?php

namespace App\Services;

use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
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
        $product = Product::with(['category', 'variants'])->find($id);

        if (!$product) {
            throw new ModelNotFoundException('Ürün bulunamadı.');
        }

        return $product;
    }

    public function create(array $data): Product
    {
        $variantsInput = $data['variants'] ?? null;
        unset($data['variants']);

        $data['slug'] = $this->generateUniqueSlug($data['name']);

        $product = DB::transaction(function () use ($data, $variantsInput) {
            $product = Product::create($data);

            $this->syncInitialVariants($product, $variantsInput);

            return $product;
        });

        $this->clearProductListCache();

        return $product->load(['category', 'variants']);
    }

    public function update(int|string $id, array $data): Product
    {
        $product = $this->findOrFail($id);
        unset($data['variants']);

        if (isset($data['name'])) {
            $data['slug'] = $this->generateUniqueSlug($data['name']);
        }

        $product->update($data);
        $this->clearProductListCache();

        return $product->fresh(['category', 'variants']);
    }

    public function delete(int|string $id): void
    {
        $product = $this->findOrFail($id);
        $product->delete();
        $this->clearProductListCache();
    }

    private function syncInitialVariants(Product $product, ?array $variantsInput): void
    {
        if (!is_array($variantsInput) || count($variantsInput) === 0) {
            ProductVariant::create([
                'product_id' => $product->id,
                'name'       => 'Standart',
                'sku'        => strtoupper(Str::slug($product->name)) . '-' . $product->id . '-STD',
                'options'    => null,
                'price'      => $product->discount_price ?? $product->price,
                'stock'      => max(0, (int) ($product->stock ?? 0)),
                'is_default' => true,
                'is_active'  => true,
            ]);

            return;
        }

        $hasDefault = collect($variantsInput)->contains(fn ($v) => !empty($v['is_default']));

        foreach ($variantsInput as $index => $variantData) {
            $isDefault = !empty($variantData['is_default']) || (!$hasDefault && $index === 0);

            ProductVariant::create([
                'product_id' => $product->id,
                'name'       => $variantData['name'],
                'sku'        => $variantData['sku'] ?? null,
                'options'    => $variantData['options'] ?? null,
                'price'      => $variantData['price'] ?? ($product->discount_price ?? $product->price),
                'stock'      => max(0, (int) ($variantData['stock'] ?? 0)),
                'is_default' => $isDefault,
                'is_active'  => $variantData['is_active'] ?? true,
            ]);
        }
    }

    private function buildQuery(array $filters)
    {
        $query = Product::with(['category', 'variants']);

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