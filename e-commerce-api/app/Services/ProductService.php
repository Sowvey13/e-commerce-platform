<?php

namespace App\Services;

use App\Http\Resources\ProductResource;
use App\Models\Category;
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

    public function list(array $filters, string $role = 'guest'): array
    {
        $normalized = $filters;
        $normalized['_role'] = strtolower(trim($role) ?: 'guest');
        ksort($normalized);
        $cacheKey = 'products:list:' . md5(json_encode($normalized));

        $payload = Cache::remember($cacheKey, now()->addMinutes(5), function () use ($filters) {
            $perPage = isset($filters['per_page']) ? max(1, min(100, (int) $filters['per_page'])) : 10;
            $paginator = $this->applySorting($this->buildQuery($filters), $filters['sort'] ?? null)
                ->paginate($perPage);

            $items = collect($paginator->items())
                ->map(function ($product) {
                    $resolved = (new ProductResource($product))->resolve();
                    return json_decode(json_encode($resolved), true) ?? [];
                })
                ->values()
                ->all();

            return [
                'items' => $items,
                'meta'  => $this->paginationMeta($paginator),
            ];
        });

        $this->trackListCacheKey($cacheKey);

        return $payload;
    }

    public function findOrFail(int|string $id): Product
    {
        $product = Product::with(['category', 'variants'])->find($id);

        if (! $product) {
            throw new ModelNotFoundException('Ürün bulunamadı.');
        }

        return $product;
    }

    public function create(array $data): Product
    {
        unset($data['image']);
        $variantsInput = $data['variants'] ?? null;
        unset($data['variants']);

        $data['slug'] = $this->generateUniqueSlug($data['name']);

        $product = DB::transaction(function () use ($data, $variantsInput) {
            $product = Product::create($data);

            $this->syncInitialVariants($product, $variantsInput);
            $this->syncProductStock($product);

            return $product;
        });

        $this->clearProductListCache();

        return $product->load(['category', 'variants']);
    }

    public function update(int|string $id, array $data): Product
    {
        unset($data['image']);
        $product = $this->findOrFail($id);
        $variantsInput = $data['variants'] ?? null;
        unset($data['variants']);

        if (isset($data['name']) && $data['name'] !== $product->name) {
            $data['slug'] = $this->generateUniqueSlug($data['name']);
        }

        DB::transaction(function () use ($product, $data, $variantsInput) {
            $product->update($data);

            if (is_array($variantsInput) && count($variantsInput) > 0) {
                $product->variants()->delete();
                $this->syncInitialVariants($product, $variantsInput);
                $this->syncProductStock($product);
            } elseif (isset($data['price']) || isset($data['discount_price']) || isset($data['stock'])) {
                $defaultVariant = $product->variants()->where('is_default', true)->first();
                if ($defaultVariant) {
                    $defaultVariant->update([
                        'price' => $data['discount_price'] ?? $data['price'] ?? $defaultVariant->price,
                        'stock' => isset($data['stock']) ? max(0, (int) $data['stock']) : $defaultVariant->stock,
                    ]);
                    $this->syncProductStock($product);
                }
            }
        });

        $this->clearProductListCache();

        return $product->fresh(['category', 'variants']);
    }

    public function delete(int|string $id): void
    {
        $product = $this->findOrFail($id);

        DB::transaction(function () use ($product) {
            $product->variants()->delete();
            $product->delete();
        });

        $this->clearProductListCache();
    }

    public function syncProductStock(Product $product): void
    {
        $variants = $product->variants()->get();

        if ($variants->isNotEmpty()) {
            $product->update([
                'stock' => (int) $variants->sum('stock'),
            ]);
        }
    }

    private function syncInitialVariants(Product $product, ?array $variantsInput): void
    {
        if (! is_array($variantsInput) || count($variantsInput) === 0) {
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

        $hasDefault = collect($variantsInput)->contains(fn ($v) => ! empty($v['is_default']));

        foreach ($variantsInput as $index => $variantData) {
            $isDefault = ! empty($variantData['is_default']) || (! $hasDefault && $index === 0);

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

        $categoryFilter = $filters['category_id'] ?? $filters['category'] ?? null;
        if (! empty($categoryFilter)) {
            $categoryIds = $this->resolveCategoryDescendantIds($categoryFilter);
            if ($categoryIds !== []) {
                $query->whereIn('category_id', $categoryIds);
            } else {
                $query->where('category_id', is_numeric($categoryFilter) ? (int) $categoryFilter : 0);
            }
        }

        if (! empty($filters['status'])) {
            $query->where('status', (string) $filters['status']);
        }

        if (! empty($filters['search'])) {
            $search = trim((string) $filters['search']);
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                    ->orWhere('description', 'like', '%' . $search . '%')
                    ->orWhere('slug', 'like', '%' . $search . '%');
            });
        }

        if (isset($filters['min_price']) && is_numeric($filters['min_price'])) {
            $query->where('price', '>=', (float) $filters['min_price']);
        }

        if (isset($filters['max_price']) && is_numeric($filters['max_price'])) {
            $query->where('price', '<=', (float) $filters['max_price']);
        }

        if (! empty($filters['in_stock'])) {
            $query->where('stock', '>', 0);
        }

        return $query;
    }

    private function resolveCategoryDescendantIds(int|string $categoryFilter): array
    {
        $categories = Category::query()->select(['id', 'slug', 'parent_id'])->get();
        if ($categories->isEmpty()) {
            return [];
        }

        $root = is_numeric($categoryFilter)
            ? $categories->firstWhere('id', (int) $categoryFilter)
            : $categories->firstWhere('slug', (string) $categoryFilter);

        if (! $root) {
            return [];
        }

        $childrenByParent = [];
        foreach ($categories as $cat) {
            if ($cat->parent_id !== null) {
                $childrenByParent[(int) $cat->parent_id][] = (int) $cat->id;
            }
        }

        $ids = [(int) $root->id];
        $queue = [(int) $root->id];

        while ($queue !== []) {
            $currentId = array_shift($queue);
            foreach ($childrenByParent[$currentId] ?? [] as $childId) {
                if (! in_array($childId, $ids, true)) {
                    $ids[] = $childId;
                    $queue[] = $childId;
                }
            }
        }

        return $ids;
    }

    private function applySorting($query, ?string $sort)
    {
        return match ($sort) {
            'price_asc'  => $query->orderBy('price', 'asc'),
            'price_desc' => $query->orderBy('price', 'desc'),
            'oldest'     => $query->oldest(),
            default      => $query->latest(),
        };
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

        if (! in_array($key, $keys, true)) {
            $keys[] = $key;
            Cache::put(self::LIST_KEYS_CACHE_KEY, $keys, now()->addHours(24));
        }
    }

    public function clearProductListCache(): void
    {
        $keys = Cache::get(self::LIST_KEYS_CACHE_KEY, []);

        foreach ($keys as $key) {
            Cache::forget($key);
        }

        Cache::forget(self::LIST_KEYS_CACHE_KEY);
    }
}