<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BannerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $rawPath = $this->image_path ?? $this->image_url ?? '';
        $imageUrl = $this->resolveUrl($rawPath);
        $status = $this->status ?? ($this->is_active ? 'active' : 'draft');

        return [
            'id'         => $this->id,
            'title'      => $this->title,
            'subtitle'   => $this->subtitle ?? null,
            'image_path' => $this->image_path,
            'image_url'  => $imageUrl,
            'link_url'   => $this->link_url,
            'position'   => $this->position ?? 'hero',
            'sort_order' => (int) ($this->sort_order ?? 0),
            'status'     => $status,
            'is_active'  => isset($this->is_active) ? (bool) $this->is_active : $status === 'active',
            'created_at' => $this->formatDate($this->created_at),
            'updated_at' => $this->formatDate($this->updated_at),
        ];
    }

    private function resolveUrl(mixed $raw): ?string
{
    if (! is_string($raw) || trim($raw) === '') {
        return null;
    }

    $trimmed = trim($raw);

    if (str_starts_with($trimmed, 'http://') || str_starts_with($trimmed, 'https://')) {
        return $trimmed;
    }

    $storefrontUrl = rtrim((string) env('STOREFRONT_URL', 'http://localhost:5175'), '/');

    if (str_starts_with($trimmed, '/images/')) {
        return $storefrontUrl . $trimmed;
    }

    if (str_starts_with($trimmed, '/storage/')) {
        return url($trimmed);
    }

    $normalized = ltrim($trimmed, '/');
    if (str_starts_with($normalized, 'images/')) {
        return $storefrontUrl . '/' . $normalized;
    }

    if (str_starts_with($normalized, 'storage/')) {
        return url('/' . $normalized);
    }

    return url('/storage/' . $normalized);
}

    private function formatDate(mixed $value): ?string
    {
        if (! $value) {
            return null;
        }

        if ($value instanceof \DateTimeInterface) {
            return $value->format(\DateTimeInterface::ATOM);
        }

        return (string) $value;
    }
}