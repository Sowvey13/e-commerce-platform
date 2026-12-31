<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class ProductVariantController extends Controller
{
    use ApiResponse;

    public function index(Request $request, int|string $productId): JsonResponse
    {
        $productExists = DB::table('products')->where('id', $productId)->exists();
        if (! $productExists) {
            return $this->error('Ürün bulunamadı.', 404);
        }

        $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
        $search = trim((string) $request->query('search', ''));

        $query = DB::table('product_variants')
            ->where('product_id', $productId)
            ->orderByDesc('id');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%");
            });
        }

        if ($request->filled('is_active')) {
            $query->where('is_active', filter_var($request->query('is_active'), FILTER_VALIDATE_BOOLEAN));
        }

        $paginator = $query->paginate($perPage);

        return $this->success($paginator, 'Ürün varyantları başarıyla listelendi.');
    }

    public function show(int|string $variantId): JsonResponse
    {
        $variant = DB::table('product_variants')->where('id', $variantId)->first();

        if (! $variant) {
            return $this->error('Varyant bulunamadı.', 404);
        }

        return $this->success($variant, 'Varyant başarıyla görüntülendi.');
    }

    public function store(Request $request, int|string $productId): JsonResponse
    {
        $productExists = DB::table('products')->where('id', $productId)->exists();
        if (! $productExists) {
            return $this->error('Ürün bulunamadı.', 404);
        }

        $validated = $request->validate([
            'sku' => ['required', 'string', 'max:100', 'unique:product_variants,sku'],
            'name' => ['required', 'string', 'max:255'],
            'price' => ['nullable', 'numeric', 'min:0'],
            'stock' => ['required', 'integer', 'min:0'],
            'is_active' => ['nullable', 'boolean'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
        ]);

        $imagePath = null;
        if ($request->hasFile('image')) {
            $imagePath = $request->file('image')->store('product-variants', 'public');
        }

        $id = DB::table('product_variants')->insertGetId([
            'product_id' => $productId,
            'sku' => $validated['sku'],
            'name' => $validated['name'],
            'price' => $validated['price'] ?? null,
            'stock' => $validated['stock'],
            'image_path' => $imagePath,
            'is_active' => array_key_exists('is_active', $validated) ? (bool) $validated['is_active'] : true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $variant = DB::table('product_variants')->where('id', $id)->first();

        return $this->success($variant, 'Varyant başarıyla oluşturuldu.', 201);
    }

    public function update(Request $request, int|string $variantId): JsonResponse
    {
        $variant = DB::table('product_variants')->where('id', $variantId)->first();
        if (! $variant) {
            return $this->error('Varyant bulunamadı.', 404);
        }

        $validated = $request->validate([
            'sku' => ['sometimes', 'required', 'string', 'max:100', Rule::unique('product_variants', 'sku')->ignore($variantId)],
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'price' => ['nullable', 'numeric', 'min:0'],
            'stock' => ['sometimes', 'required', 'integer', 'min:0'],
            'is_active' => ['nullable', 'boolean'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
        ]);

        $updateData = [];

        foreach (['sku', 'name', 'price', 'stock'] as $field) {
            if (array_key_exists($field, $validated)) {
                $updateData[$field] = $validated[$field];
            }
        }

        if (array_key_exists('is_active', $validated)) {
            $updateData['is_active'] = (bool) $validated['is_active'];
        }

        if ($request->hasFile('image')) {
            if ($variant->image_path && Storage::disk('public')->exists($variant->image_path)) {
                Storage::disk('public')->delete($variant->image_path);
            }
            $updateData['image_path'] = $request->file('image')->store('product-variants', 'public');
        }

        if ($updateData !== []) {
            $updateData['updated_at'] = now();
            DB::table('product_variants')->where('id', $variantId)->update($updateData);
        }

        $updated = DB::table('product_variants')->where('id', $variantId)->first();

        return $this->success($updated, 'Varyant başarıyla güncellendi.');
    }

    public function destroy(int|string $variantId): JsonResponse
    {
        $variant = DB::table('product_variants')->where('id', $variantId)->first();
        if (! $variant) {
            return $this->error('Varyant bulunamadı.', 404);
        }

        if ($variant->image_path && Storage::disk('public')->exists($variant->image_path)) {
            Storage::disk('public')->delete($variant->image_path);
        }

        DB::table('product_variants')->where('id', $variantId)->delete();

        return $this->success(null, 'Varyant başarıyla silindi.');
    }
}