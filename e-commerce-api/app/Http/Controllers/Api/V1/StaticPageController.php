<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\StaticPageService;
use App\Traits\ApiResponse;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;

class StaticPageController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly StaticPageService $staticPageService
    ) {}

    public function index(Request $request)
    {
        $perPage = min(50, max(1, (int) $request->query('per_page', 20)));

        return $this->success(
            $this->staticPageService->listActive($perPage),
            'Statik sayfalar listelendi.'
        );
    }

    public function show(string $slug)
    {
        try {
            $page = $this->staticPageService->findActiveBySlug($slug);

            return $this->success($page, 'Statik sayfa getirildi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }

    public function adminIndex(Request $request)
    {
        $perPage = min(50, max(1, (int) $request->query('per_page', 20)));

        return $this->success(
            $this->staticPageService->listAllForAdmin($perPage),
            'Tüm statik sayfalar listelendi.'
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title'     => 'required|string|max:255',
            'slug'      => 'nullable|string|max:255|unique:pages,slug',
            'content'   => 'required|string',
            'is_active' => 'nullable|boolean',
        ]);

        $page = $this->staticPageService->create($validated);

        return $this->success($page, 'Statik sayfa oluşturuldu.', 201);
    }

    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'title'     => 'sometimes|required|string|max:255',
            'slug'      => 'sometimes|nullable|string|max:255',
            'content'   => 'sometimes|required|string',
            'is_active' => 'sometimes|boolean',
        ]);

        try {
            $page = $this->staticPageService->update($id, $validated);

            return $this->success($page, 'Statik sayfa güncellendi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }

    public function destroy($id)
    {
        try {
            $this->staticPageService->delete($id);

            return $this->success(null, 'Statik sayfa silindi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }
}