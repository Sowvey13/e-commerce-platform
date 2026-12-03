<?php

namespace App\Services;

use App\Models\Banner;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Carbon;

class CampaignBannerService
{
    public function listActive(?string $position = null, int $perPage = 20): LengthAwarePaginator
    {
        $now = Carbon::now();

        return Banner::where('is_active', true)
            ->when($position, fn ($query) => $query->where('position', $position))
            ->where(function ($query) use ($now) {
                $query->whereNull('starts_at')
                    ->orWhere('starts_at', '<=', $now);
            })
            ->where(function ($query) use ($now) {
                $query->whereNull('ends_at')
                    ->orWhere('ends_at', '>=', $now);
            })
            ->orderBy('sort_order')
            ->orderByDesc('id')
            ->paginate($perPage);
    }

    public function listAllForAdmin(?string $position = null, int $perPage = 20): LengthAwarePaginator
    {
        return Banner::when($position, fn ($query) => $query->where('position', $position))
            ->orderBy('sort_order')
            ->orderByDesc('id')
            ->paginate($perPage);
    }

    public function create(array $data): Banner
    {
        $title = isset($data['title']) ? trim((string) $data['title']) : '';

        return Banner::create([
            'title'      => $title !== '' ? $title : null,
            'subtitle'   => $data['subtitle'] ?? null,
            'image_url'  => $data['image_url'],
            'link_url'   => $data['link_url'] ?? null,
            'position'   => $data['position'] ?? 'hero',
            'sort_order' => $data['sort_order'] ?? 0,
            'is_active'  => $data['is_active'] ?? true,
            'starts_at'  => $data['starts_at'] ?? null,
            'ends_at'    => $data['ends_at'] ?? null,
        ]);
    }

    public function update(int|string $id, array $data): Banner
    {
        $banner = Banner::find($id);

        if (!$banner) {
            throw new ModelNotFoundException('Kampanya bannerı bulunamadı.');
        }

        if (array_key_exists('title', $data)) {
            $trimmed = trim((string) ($data['title'] ?? ''));
            $data['title'] = $trimmed !== '' ? $trimmed : null;
        }

        $banner->update($data);

        return $banner->fresh();
    }

    public function delete(int|string $id): void
    {
        $banner = Banner::find($id);

        if (!$banner) {
            throw new ModelNotFoundException('Kampanya bannerı bulunamadı.');
        }

        $banner->delete();
    }
}