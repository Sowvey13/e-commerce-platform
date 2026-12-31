<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\StorefrontSectionService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StorefrontSectionController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly StorefrontSectionService $storefrontSectionService
    ) {}

    public function index(): JsonResponse
    {
        $sections = $this->storefrontSectionService->list();

        return $this->success($sections, 'Vitrin blokları başarıyla listelendi.');
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'section_key' => ['required', 'string', 'max:100'],
            'title' => ['required', 'string', 'max:160'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:100'],
            'is_active' => ['nullable', 'boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'excluded_product_ids' => ['nullable', 'array'],
            'excluded_product_ids.*' => ['integer', 'min:1'],
        ]);

        $section = $this->storefrontSectionService->create($validated);

        return $this->success($section, 'Vitrin bloğu oluşturuldu.', 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'section_key' => ['sometimes', 'string', 'max:100'],
            'title' => ['sometimes', 'string', 'max:160'],
            'limit' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
            'excluded_product_ids' => ['sometimes', 'array'],
            'excluded_product_ids.*' => ['integer', 'min:1'],
        ]);

        $section = $this->storefrontSectionService->update($id, $validated);

        if (! $section) {
            return $this->error('Vitrin bloğu bulunamadı.', 404);
        }

        return $this->success($section, 'Vitrin bloğu güncellendi.');
    }

    public function destroy(int $id): JsonResponse
    {
        $this->storefrontSectionService->delete($id);

        return $this->success(null, 'Vitrin bloğu silindi.');
    }
}