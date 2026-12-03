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

class ProductController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly ProductService $productService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $payload = $this->productService->list($request->query());

        return $this->success($payload, 'Ürünler başarıyla listelendi.');
    }

    public function show(int|string $id): JsonResponse
    {
        return $this->handleNotFound(
            fn () => $this->success(
                new ProductResource($this->productService->findOrFail($id)),
                'Ürün başarıyla görüntülendi.'
            )
        );
    }

    public function store(StoreProductRequest $request): JsonResponse
    {
        $product = $this->productService->create($request->validated());

        return $this->success(new ProductResource($product), 'Ürün başarıyla oluşturuldu.', 201);
    }

    public function update(UpdateProductRequest $request, int|string $id): JsonResponse
    {
        return $this->handleNotFound(
            fn () => $this->success(
                new ProductResource($this->productService->update($id, $request->validated())),
                'Ürün başarıyla güncellendi.'
            )
        );
    }

    public function destroy(int|string $id): JsonResponse
    {
        return $this->handleNotFound(function () use ($id) {
            $this->productService->delete($id);

            return $this->success(null, 'Ürün başarıyla silindi.');
        });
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