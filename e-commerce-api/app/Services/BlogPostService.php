<?php

namespace App\Services;

use App\Models\Post;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

class BlogPostService
{
    public function listPublished(int $perPage = 10): LengthAwarePaginator
    {
        return Post::with(['author:id,name', 'product:id,name,slug'])
            ->where('status', 'published')
            ->where(function ($query) {
                $query->whereNull('published_at')
                    ->orWhere('published_at', '<=', Carbon::now());
            })
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->paginate($perPage);
    }

    public function listAllForAdmin(int $perPage = 15): LengthAwarePaginator
    {
        return Post::with(['author:id,name', 'product:id,name,slug'])
            ->latest()
            ->paginate($perPage);
    }

    public function findPublishedBySlug(string $slug): Post
    {
        $post = Post::with(['author:id,name', 'product:id,name,slug'])
            ->where('slug', $slug)
            ->where('status', 'published')
            ->where(function ($query) {
                $query->whereNull('published_at')
                    ->orWhere('published_at', '<=', Carbon::now());
            })
            ->first();

        if (!$post) {
            throw new ModelNotFoundException('Blog yazısı bulunamadı.');
        }

        return $post;
    }

    public function create(array $data, ?int $authorId = null): Post
    {
        $slug = $this->generateUniqueSlug($data['slug'] ?? $data['title']);
        $status = $data['status'] ?? 'draft';

        return Post::create([
            'author_id'    => $authorId,
            'product_id'   => $data['product_id'] ?? null,
            'title'        => $data['title'],
            'slug'         => $slug,
            'excerpt'      => $data['excerpt'] ?? null,
            'content'      => $data['content'],
            'cover_image'  => $data['cover_image'] ?? null,
            'status'       => $status,
            'published_at' => $status === 'published'
                ? ($data['published_at'] ?? Carbon::now())
                : ($data['published_at'] ?? null),
        ])->load(['author:id,name', 'product:id,name,slug']);
    }

    public function update(int|string $id, array $data): Post
    {
        $post = Post::find($id);

        if (!$post) {
            throw new ModelNotFoundException('Blog yazısı bulunamadı.');
        }

        if (isset($data['slug'])) {
            $data['slug'] = $this->generateUniqueSlug($data['slug'], $post->id);
        } elseif (isset($data['title']) && empty($post->slug)) {
            $data['slug'] = $this->generateUniqueSlug($data['title'], $post->id);
        }

        if (array_key_exists('product_id', $data) && $data['product_id'] === '') {
            $data['product_id'] = null;
        }

        $nextStatus = $data['status'] ?? $post->status;
        if ($nextStatus === 'published' && !$post->published_at && empty($data['published_at'])) {
            $data['published_at'] = Carbon::now();
        }

        $post->update($data);

        return $post->fresh()->load(['author:id,name', 'product:id,name,slug']);
    }

    public function delete(int|string $id): void
    {
        $post = Post::find($id);

        if (!$post) {
            throw new ModelNotFoundException('Blog yazısı bulunamadı.');
        }

        $post->delete();
    }

    private function generateUniqueSlug(string $source, ?int $ignoreId = null): string
    {
        $baseSlug = Str::slug($source);
        $baseSlug = $baseSlug !== '' ? $baseSlug : 'yazi';
        $slug = $baseSlug;
        $counter = 1;

        while (
            Post::where('slug', $slug)
                ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}