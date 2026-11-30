<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProductRequest;
use App\Http\Requests\UpdateProductRequest;
use App\Http\Resources\ProductResource;
use App\Services\ProductService;
use App\Traits\ApiResponse;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly ProductService $productService
    ) {}

    public function index(Request $request)
    {
        $payload = $this->productService->list($request->query());

        return $this->success($payload, 'Ürünler başarıyla listelendi.');
    }

    public function show($id)
    {
        try {
            $product = $this->productService->findOrFail($id);

            return $this->success(new ProductResource($product), 'Ürün başarıyla görüntülendi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }

    public function store(StoreProductRequest $request)
    {
        $product = $this->productService->create($request->validated());

        return $this->success(new ProductResource($product), 'Ürün başarıyla oluşturuldu.', 201);
    }

    public function update(UpdateProductRequest $request, $id)
    {
        try {
            $product = $this->productService->update($id, $request->validated());

            return $this->success(new ProductResource($product), 'Ürün başarıyla güncellendi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }

    public function destroy($id)
    {
        try {
            $this->productService->delete($id);

            return $this->success(null, 'Ürün başarıyla silindi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }
}