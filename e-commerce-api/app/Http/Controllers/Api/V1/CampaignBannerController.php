<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\CampaignBannerService;
use App\Traits\ApiResponse;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;

class CampaignBannerController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly CampaignBannerService $campaignBannerService
    ) {}

    public function index(Request $request)
    {
        $position = $request->query('position');
        $perPage = min(50, max(1, (int) $request->query('per_page', 20)));

        return $this->success(
            $this->campaignBannerService->listActive(
                is_string($position) && $position !== '' ? $position : null,
                $perPage
            ),
            'Aktif kampanya bannerları listelendi.'
        );
    }

    public function adminIndex(Request $request)
    {
        $position = $request->query('position');
        $perPage = min(50, max(1, (int) $request->query('per_page', 20)));

        return $this->success(
            $this->campaignBannerService->listAllForAdmin(
                is_string($position) && $position !== '' ? $position : null,
                $perPage
            ),
            'Tüm kampanya bannerları listelendi.'
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title'      => 'nullable|string|max:255',
            'subtitle'   => 'nullable|string|max:255',
            'image_url'  => 'required|string|max:500',
            'link_url'   => 'nullable|string|max:500',
            'position'   => 'nullable|string|max:50',
            'sort_order' => 'nullable|integer|min:0',
            'is_active'  => 'nullable|boolean',
            'starts_at'  => 'nullable|date',
            'ends_at'    => 'nullable|date|after_or_equal:starts_at',
        ]);

        $banner = $this->campaignBannerService->create($validated);

        return $this->success($banner, 'Kampanya bannerı oluşturuldu.', 201);
    }

    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'title'      => 'sometimes|nullable|string|max:255',
            'subtitle'   => 'nullable|string|max:255',
            'image_url'  => 'sometimes|required|string|max:500',
            'link_url'   => 'nullable|string|max:500',
            'position'   => 'sometimes|nullable|string|max:50',
            'sort_order' => 'sometimes|integer|min:0',
            'is_active'  => 'sometimes|boolean',
            'starts_at'  => 'nullable|date',
            'ends_at'    => 'nullable|date',
        ]);

        try {
            $banner = $this->campaignBannerService->update($id, $validated);

            return $this->success($banner, 'Kampanya bannerı güncellendi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }

    public function destroy($id)
    {
        try {
            $this->campaignBannerService->delete($id);

            return $this->success(null, 'Kampanya bannerı silindi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }
}