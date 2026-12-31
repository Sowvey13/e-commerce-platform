<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\BlogPostService;
use App\Traits\ApiResponse;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class BlogPostController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly BlogPostService $blogPostService
    ) {}

    public function index(Request $request)
    {
        $perPage = min(50, max(1, (int) $request->query('per_page', 10)));

        return $this->success(
            $this->blogPostService->listPublished($perPage),
            'Yayınlanan blog yazıları listelendi.'
        );
    }

    public function show(string $slug)
    {
        try {
            $post = $this->blogPostService->findPublishedBySlug($slug);

            return $this->success($post, 'Blog yazısı getirildi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }

    public function adminIndex(Request $request)
    {
        $perPage = min(50, max(1, (int) $request->query('per_page', 15)));

        return $this->success(
            $this->blogPostService->listAllForAdmin($perPage),
            'Tüm blog yazıları listelendi.'
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title'        => 'required|string|max:255',
            'slug'         => 'nullable|string|max:255|unique:posts,slug',
            'excerpt'      => 'nullable|string|max:500',
            'content'      => 'required|string',
            'cover_image'  => 'nullable|string|max:500',
            'product_id'   => 'nullable|integer|exists:products,id',
            'status'       => 'nullable|in:draft,published',
            'published_at' => 'nullable|date',
        ]);

        $post = $this->blogPostService->create($validated, Auth::id() ? (int) Auth::id() : null);

        return $this->success($post, 'Blog yazısı oluşturuldu.', 201);
    }

    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'title'        => 'sometimes|required|string|max:255',
            'slug'         => 'sometimes|nullable|string|max:255',
            'excerpt'      => 'nullable|string|max:500',
            'content'      => 'sometimes|required|string',
            'cover_image'  => 'nullable|string|max:500',
            'product_id'   => 'nullable|integer|exists:products,id',
            'status'       => 'sometimes|in:draft,published',
            'published_at' => 'nullable|date',
        ]);

        try {
            $post = $this->blogPostService->update($id, $validated);

            return $this->success($post, 'Blog yazısı güncellendi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }

    public function destroy($id)
    {
        try {
            $this->blogPostService->delete($id);

            return $this->success(null, 'Blog yazısı silindi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }
}