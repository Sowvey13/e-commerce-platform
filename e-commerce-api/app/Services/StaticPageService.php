<?php

namespace App\Services;

use App\Models\Page;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Str;

class StaticPageService
{
    public function listActive(int $perPage = 20): LengthAwarePaginator
    {
        return Page::where('is_active', true)
            ->orderBy('id')
            ->paginate($perPage);
    }

    public function listAllForAdmin(int $perPage = 20): LengthAwarePaginator
    {
        return Page::orderBy('id')->paginate($perPage);
    }

    public function findActiveBySlug(string $slug): Page
    {
        $page = Page::where('slug', $slug)
            ->where('is_active', true)
            ->first();

        if (!$page) {
            throw new ModelNotFoundException('Statik sayfa bulunamadı.');
        }

        return $page;
    }

    public function create(array $data): Page
    {
        $slug = $this->generateUniqueSlug($data['slug'] ?? $data['title']);

        return Page::create([
            'title'     => $data['title'],
            'slug'      => $slug,
            'content'   => $data['content'],
            'is_active' => $data['is_active'] ?? true,
        ]);
    }

    public function update(int|string $id, array $data): Page
    {
        $page = Page::find($id);

        if (!$page) {
            throw new ModelNotFoundException('Statik sayfa bulunamadı.');
        }

        if (isset($data['slug'])) {
            $data['slug'] = $this->generateUniqueSlug($data['slug'], $page->id);
        }

        $page->update($data);

        return $page->fresh();
    }

    public function delete(int|string $id): void
    {
        $page = Page::find($id);

        if (!$page) {
            throw new ModelNotFoundException('Statik sayfa bulunamadı.');
        }

        $page->delete();
    }

    private function generateUniqueSlug(string $source, ?int $ignoreId = null): string
    {
        $baseSlug = Str::slug($source);
        $baseSlug = $baseSlug !== '' ? $baseSlug : 'sayfa';
        $slug = $baseSlug;
        $counter = 1;

        while (
            Page::where('slug', $slug)
                ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}