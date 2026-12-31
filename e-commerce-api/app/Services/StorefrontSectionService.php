<?php

namespace App\Services;

use App\Models\StorefrontSection;
use Illuminate\Database\Eloquent\Collection;

class StorefrontSectionService
{
    /**
     * @return Collection<int, StorefrontSection>
     */
    public function list(): Collection
    {
        return StorefrontSection::query()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): StorefrontSection
    {
        $nextOrder = ((int) StorefrontSection::query()->max('sort_order')) + 1;

        return StorefrontSection::query()->create([
            'section_key' => (string) $data['section_key'],
            'title' => (string) $data['title'],
            'limit' => isset($data['limit']) ? (int) $data['limit'] : 12,
            'is_active' => array_key_exists('is_active', $data) ? (bool) $data['is_active'] : true,
            'sort_order' => isset($data['sort_order']) ? (int) $data['sort_order'] : $nextOrder,
            'excluded_product_ids' => $this->normalizeExcludedIds($data['excluded_product_ids'] ?? []),
        ]);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(int $id, array $data): ?StorefrontSection
    {
        $section = StorefrontSection::query()->find($id);

        if (! $section && in_array($id, [1, 2], true)) {
            $section = StorefrontSection::query()->create([
                'section_key' => $id === 1 ? 'home_featured' : 'product_detail_related',
                'title' => $id === 1 ? 'Ana Sayfa Öne Çıkanlar' : 'Diğer Ürünlere Göz At',
                'limit' => 12,
                'is_active' => true,
                'sort_order' => $id,
                'excluded_product_ids' => [],
            ]);
        }

        if (! $section) {
            return null;
        }

        $payload = [];

        foreach (['section_key', 'title', 'limit', 'is_active', 'sort_order'] as $field) {
            if (array_key_exists($field, $data)) {
                $payload[$field] = $data[$field];
            }
        }

        if (array_key_exists('excluded_product_ids', $data)) {
            $payload['excluded_product_ids'] = $this->normalizeExcludedIds($data['excluded_product_ids']);
        }

        $section->update($payload);

        return $section->fresh();
    }

    public function delete(int $id): bool
    {
        $section = StorefrontSection::query()->find($id);

        if (! $section) {
            return false;
        }

        return (bool) $section->delete();
    }

    /**
     * @param  mixed  $ids
     * @return array<int, int>
     */
    private function normalizeExcludedIds(mixed $ids): array
    {
        if (! is_array($ids)) {
            return [];
        }

        $normalized = [];
        foreach ($ids as $id) {
            $intId = (int) $id;
            if ($intId > 0) {
                $normalized[] = $intId;
            }
        }

        return array_values(array_unique($normalized));
    }
}