<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProductRequest;
use App\Http\Requests\UpdateProductRequest;
use App\Http\Resources\ProductResource;
use App\Services\ProductService;
use App\Traits\ApiResponse;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Throwable;

class ProductController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly ProductService $productService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $role = strtolower((string) ($user?->role ?? 'guest'));
        $payload = $this->productService->list($request->query(), $role);

        return $this->success($payload, 'Ürünler başarıyla listelendi.');
    }

    public function show(Request $request, int|string $id): JsonResponse
    {
        return $this->handleNotFound(function () use ($id) {
            $product = $this->productService->findOrFail($id);

            if (method_exists($product, 'loadMissing')) {
                $product->loadMissing(['category', 'variants']);
            }

            return $this->success(
                new ProductResource($product),
                'Ürün başarıyla görüntülendi.'
            );
        });
    }

    public function store(StoreProductRequest $request): JsonResponse
    {
        $data = $request->validated();
        $uploadedPath = null;

        if ($request->hasFile('image')) {
            $uploadedPath = $request->file('image')->store('products', 'public');
            $data['image_path'] = $uploadedPath;
        }

        unset($data['image']);

        if (isset($data['status']) && ! array_key_exists('is_active', $data)) {
            $data['is_active'] = $data['status'] === 'active';
        }

        if (array_key_exists('is_featured', $data)) {
            $data['is_featured'] = filter_var($data['is_featured'], FILTER_VALIDATE_BOOLEAN);
        }

        try {
            $product = $this->productService->create($data);
        } catch (Throwable $e) {
            if ($uploadedPath && Storage::disk('public')->exists($uploadedPath)) {
                Storage::disk('public')->delete($uploadedPath);
            }
            throw $e;
        }

        if (method_exists($product, 'loadMissing')) {
            $product->loadMissing(['category', 'variants']);
        }

        return $this->success(
            new ProductResource($product),
            'Ürün başarıyla oluşturuldu.',
            201
        );
    }

    public function update(UpdateProductRequest $request, int|string $id): JsonResponse
    {
        return $this->handleNotFound(function () use ($request, $id) {
            $existing = $this->productService->findOrFail($id);
            $oldPath = $this->normalizeStoragePath($existing->image_path ?? null);
            $data = $request->validated();

            $newPath = null;
            if ($request->hasFile('image')) {
                $newPath = $request->file('image')->store('products', 'public');
                $data['image_path'] = $newPath;
            }

            unset($data['image']);

            if (isset($data['status']) && ! array_key_exists('is_active', $data)) {
                $data['is_active'] = $data['status'] === 'active';
            }

            if (array_key_exists('is_featured', $data)) {
                $data['is_featured'] = filter_var($data['is_featured'], FILTER_VALIDATE_BOOLEAN);
            }

            try {
                $product = $this->productService->update($id, $data);
            } catch (Throwable $e) {
                if ($newPath && Storage::disk('public')->exists($newPath)) {
                    Storage::disk('public')->delete($newPath);
                }
                throw $e;
            }

            if ($newPath && $oldPath && $oldPath !== $newPath && Storage::disk('public')->exists($oldPath)) {
                Storage::disk('public')->delete($oldPath);
            }

            if (method_exists($product, 'loadMissing')) {
                $product->loadMissing(['category', 'variants']);
            }

            return $this->success(
                new ProductResource($product),
                'Ürün başarıyla güncellendi.'
            );
        });
    }

    public function destroy(int|string $id): JsonResponse
    {
        return $this->handleNotFound(function () use ($id) {
            $existing = $this->productService->findOrFail($id);
            $oldPath = $this->normalizeStoragePath($existing->image_path ?? null);

            $this->productService->delete($id);

            if ($oldPath && Storage::disk('public')->exists($oldPath)) {
                Storage::disk('public')->delete($oldPath);
            }

            return $this->success(null, 'Ürün başarıyla silindi.');
        });
    }

    private function normalizeStoragePath(?string $path): ?string
    {
        if (! is_string($path) || trim($path) === '') {
            return null;
        }

        $clean = parse_url($path, PHP_URL_PATH) ?: $path;
        $clean = ltrim($clean, '/');

        if (str_starts_with($clean, 'storage/')) {
            $clean = substr($clean, strlen('storage/'));
        }

        return $clean !== '' ? $clean : null;
    }

    private function handleNotFound(callable $callback): JsonResponse
    {
        try {
            return $callback();
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }
}