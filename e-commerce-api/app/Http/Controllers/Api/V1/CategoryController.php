<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreCategoryRequest;
use App\Http\Requests\UpdateCategoryRequest;
use App\Http\Resources\CategoryResource;
use App\Services\CategoryService;
use App\Traits\ApiResponse;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly CategoryService $categoryService
    ) {}

    public function index(Request $request)
    {
        $categories = $this->categoryService->list($request);

        return $this->success($categories, 'Kategoriler başarıyla listelendi.');
    }

    public function show($id)
    {
        try {
            $category = $this->categoryService->findOrFail($id);

            return $this->success(new CategoryResource($category), 'Kategori başarıyla görüntülendi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }

    public function store(StoreCategoryRequest $request)
    {
        $category = $this->categoryService->create($request->validated());

        return $this->success(new CategoryResource($category), 'Kategori başarıyla oluşturuldu.', 201);
    }

    public function update(UpdateCategoryRequest $request, $id)
    {
        try {
            $category = $this->categoryService->update($id, $request->validated());

            return $this->success(new CategoryResource($category), 'Kategori başarıyla güncellendi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        } catch (\InvalidArgumentException $e) {
            return $this->error($e->getMessage(), 422);
        }
    }

    public function destroy($id)
    {
        try {
            $this->categoryService->delete($id);

            return $this->success(null, 'Kategori başarıyla silindi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }
}