<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\BannerResource;
use App\Models\Banner;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class CampaignBannerController extends Controller
{
    use ApiResponse;

    public function index()
    {
        $banners = Banner::query()
            ->where(function ($q) {
                $q->where('status', 'active')
                    ->orWhere(function ($sub) {
                        $sub->whereNull('status')->where('is_active', true);
                    });
            })
            ->orderBy('sort_order')
            ->orderByDesc('id')
            ->get();

        return $this->success(
            BannerResource::collection($banners),
            'Aktif bannerlar listelendi.'
        );
    }

    public function adminIndex(Request $request)
    {
        $perPage = max(1, min(100, (int) $request->query('per_page', 10)));
        $query = Banner::query()->orderBy('sort_order')->orderByDesc('id');

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('link_url', 'like', "%{$search}%");
            });
        }

        $status = trim((string) $request->query('status', ''));
        if ($status !== '') {
            if ($status === 'active') {
                $query->where(function ($q) {
                    $q->where('status', 'active')
                        ->orWhere(function ($sub) {
                            $sub->whereNull('status')->where('is_active', true);
                        });
                });
            } elseif ($status === 'inactive') {
                $query->where(function ($q) {
                    $q->where('status', 'inactive')
                        ->orWhere(function ($sub) {
                            $sub->whereNull('status')->where('is_active', false);
                        });
                });
            } else {
                $query->where('status', $status);
            }
        }

        $paginator = $query->paginate($perPage);

        return $this->success([
            'items' => BannerResource::collection(collect($paginator->items())),
            'meta'  => [
                'current_page' => $paginator->currentPage(),
                'last_page'    => $paginator->lastPage(),
                'per_page'     => $paginator->perPage(),
                'total'        => $paginator->total(),
            ],
        ], 'Bannerlar listelendi.');
    }

    public function show(Banner $banner)
    {
        return $this->success(new BannerResource($banner), 'Banner detayı getirildi.');
    }

    public function store(Request $request)
    {
        $this->normalizeStatusInput($request);

        $validated = $request->validate([
            'title'      => 'nullable|string|max:160',
            'image'      => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096|required_without:image_url',
            'image_url'  => 'nullable|string|max:255|required_without:image',
            'link_url'   => 'nullable|string|max:255',
            'position'   => 'required|in:hero,mid,bottom',
            'sort_order' => 'nullable|integer|min:0',
            'status'     => 'nullable|in:draft,active,inactive',
            'is_active'  => 'nullable|boolean',
        ]);

        if ($request->hasFile('image')) {
            $path = $request->file('image')->store('banners', 'public');
            $validated['image_path'] = $path;
            $validated['image_url'] = '/storage/' . $path;
        }

        unset($validated['image']);

        $validated['status'] = $validated['status'] ?? 'draft';
        $validated['is_active'] = $validated['status'] === 'active';

        $banner = Banner::create($validated);

        return $this->success(new BannerResource($banner), 'Banner oluşturuldu.', 201);
    }

    public function update(Request $request, int|string $id)
    {
        $banner = Banner::findOrFail($id);
        $this->normalizeStatusInput($request);

        $validated = $request->validate([
            'title'      => 'nullable|string|max:160',
            'image'      => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
            'image_url'  => 'nullable|string|max:255',
            'link_url'   => 'nullable|string|max:255',
            'position'   => 'sometimes|required|in:hero,mid,bottom',
            'sort_order' => 'nullable|integer|min:0',
            'status'     => 'nullable|in:draft,active,inactive',
            'is_active'  => 'nullable|boolean',
        ]);

        if ($request->hasFile('image')) {
            $oldPath = $banner->image_path ?? null;
            if ($oldPath && Storage::disk('public')->exists($oldPath)) {
                Storage::disk('public')->delete($oldPath);
            }

            $path = $request->file('image')->store('banners', 'public');
            $validated['image_path'] = $path;
            $validated['image_url'] = '/storage/' . $path;
        }

        unset($validated['image']);

        if (array_key_exists('status', $validated) && $validated['status'] !== null) {
            $validated['is_active'] = $validated['status'] === 'active';
        } elseif (array_key_exists('is_active', $validated)) {
            $validated['status'] = $validated['is_active'] ? 'active' : 'inactive';
        }

        $banner->update($validated);

        return $this->success(new BannerResource($banner->fresh()), 'Banner güncellendi.');
    }

    public function destroy(Banner $banner)
    {
        $oldPath = $banner->image_path ?? null;
        if ($oldPath && Storage::disk('public')->exists($oldPath)) {
            Storage::disk('public')->delete($oldPath);
        }

        $banner->delete();

        return $this->success(null, 'Banner silindi.');
    }

    private function normalizeStatusInput(Request $request): void
    {
        if ($request->has('is_active')) {
            $val = $request->input('is_active');
            if (is_string($val)) {
                $request->merge([
                    'is_active' => in_array(strtolower($val), ['1', 'true', 'on', 'yes'], true),
                ]);
            }
        }
    }
}