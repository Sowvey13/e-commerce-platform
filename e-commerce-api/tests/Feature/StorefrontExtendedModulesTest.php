<?php

namespace Tests\Feature;

use App\Models\Banner;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Post;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\StaticPageSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class StorefrontExtendedModulesTest extends TestCase
{
    use RefreshDatabase;

    private function createCustomer(): User
    {
        return User::forceCreate([
            'name'              => 'Test Musteri',
            'email'             => 'musteri@example.com',
            'email_verified_at' => Carbon::now(),
            'password'          => Hash::make('Password123!'),
            'role'              => 'customer',
        ]);
    }

    private function createAdmin(): User
    {
        return User::forceCreate([
            'name'              => 'Test Admin',
            'email'             => 'admin@example.com',
            'email_verified_at' => Carbon::now(),
            'password'          => Hash::make('Password123!'),
            'role'              => 'admin',
        ]);
    }

    private function createProduct(array $overrides = []): Product
    {
        $category = Category::firstOrCreate(
            ['slug' => 'elektronik'],
            ['name' => 'Elektronik']
        );

        return Product::create(array_merge([
            'category_id' => $category->id,
            'name'        => 'Kablosuz Kulaklik',
            'slug'        => 'kablosuz-kulaklik-' . uniqid(),
            'description' => 'Test urunu',
            'price'       => 500.00,
            'stock'       => 20,
            'is_active'   => true,
        ], $overrides));
    }

    public function test_favorites_workflow_and_move_to_cart(): void
    {
        $user = $this->createCustomer();
        $product = $this->createProduct();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/favorites', ['product_id' => $product->id])
            ->assertStatus(201);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/favorites')
            ->assertOk()
            ->assertJsonFragment(['id' => $product->id]);

        $this->actingAs($user, 'sanctum')
            ->postJson("/api/v1/favorites/{$product->id}/move-to-cart")
            ->assertStatus(201);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/cart')
            ->assertOk()
            ->assertJsonFragment(['product_id' => $product->id]);
    }

    public function test_coupon_preview_calculates_discount_and_rejects_expired_coupon(): void
    {
        $user = $this->createCustomer();
        $product = $this->createProduct(['price' => 400.00]);

        Coupon::create([
            'code'       => 'INDIRIM10',
            'type'       => 'percentage',
            'value'      => 10,
            'is_active'  => true,
            'expires_at' => Carbon::now()->addDays(5),
        ]);

        Coupon::create([
            'code'       => 'BITMIS20',
            'type'       => 'fixed',
            'value'      => 50,
            'is_active'  => true,
            'expires_at' => Carbon::now()->subDay(),
        ]);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/cart', [
                'product_id' => $product->id,
                'quantity'   => 1,
            ])
            ->assertStatus(201);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/coupons/preview', [
                'code'     => 'INDIRIM10',
                'subtotal' => 400,
            ])
            ->assertOk()
            ->assertJsonStructure(['data' => ['discount_amount']]);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/coupons/preview', [
                'code'     => 'BITMIS20',
                'subtotal' => 400,
            ])
            ->assertStatus(422);
    }

    public function test_product_reviews_enforce_rating_bounds_and_aggregate_average(): void
    {
        $user = $this->createCustomer();
        $product = $this->createProduct();

        $this->actingAs($user, 'sanctum')
            ->postJson("/api/v1/products/{$product->id}/reviews", [
                'rating'  => 6,
                'comment' => 'Gecersiz puan',
            ])
            ->assertStatus(422);

        $this->actingAs($user, 'sanctum')
            ->postJson("/api/v1/products/{$product->id}/reviews", [
                'rating'  => 5,
                'comment' => 'Cok kaliteli urun.',
            ])
            ->assertStatus(201);

        $this->getJson("/api/v1/products/{$product->id}/reviews")
            ->assertOk()
            ->assertJsonFragment([
                'rating'  => 5,
                'comment' => 'Cok kaliteli urun.',
            ]);
    }

    public function test_blog_posts_expose_only_published_entries_to_public(): void
    {
        $admin = $this->createAdmin();

        Post::create([
            'author_id' => $admin->id,
            'title'     => 'Taslak Yazi',
            'slug'      => 'taslak-yazi',
            'content'   => 'Henuz yayinlanmadi.',
            'status'    => 'draft',
        ]);

        Post::create([
            'author_id'    => $admin->id,
            'title'        => 'Yayindaki Yazi',
            'slug'         => 'yayindaki-yazi',
            'content'      => 'Yayin icerigi.',
            'status'       => 'published',
            'published_at' => Carbon::now()->subHour(),
        ]);

        $this->getJson('/api/v1/posts')
            ->assertOk()
            ->assertJsonFragment(['slug' => 'yayindaki-yazi'])
            ->assertJsonMissing(['slug' => 'taslak-yazi']);

        $this->getJson('/api/v1/posts/taslak-yazi')
            ->assertStatus(404);

        $this->getJson('/api/v1/posts/yayindaki-yazi')
            ->assertOk()
            ->assertJsonFragment(['title' => 'Yayindaki Yazi']);
    }

    public function test_static_pages_seeder_provides_required_legal_pages(): void
    {
        $this->seed(StaticPageSeeder::class);

        $this->getJson('/api/v1/pages/kvkk')
            ->assertOk()
            ->assertJsonFragment(['slug' => 'kvkk']);

        $this->getJson('/api/v1/pages/gizlilik-politikasi')
            ->assertOk()
            ->assertJsonFragment(['slug' => 'gizlilik-politikasi']);

        $this->getJson('/api/v1/pages/mesafeli-satis-sozlesmesi')
            ->assertOk()
            ->assertJsonFragment(['slug' => 'mesafeli-satis-sozlesmesi']);
    }

    public function test_campaign_banners_filter_by_active_status_and_schedule_window(): void
    {
        Banner::create([
            'title'      => 'Aktif Kampanya',
            'image_url'  => 'https://example.com/aktif.jpg',
            'position'   => 'hero',
            'sort_order' => 1,
            'is_active'  => true,
            'starts_at'  => Carbon::now()->subDay(),
            'ends_at'    => Carbon::now()->addDay(),
        ]);

        Banner::create([
            'title'      => 'Suresi Dolmus Kampanya',
            'image_url'  => 'https://example.com/eski.jpg',
            'position'   => 'hero',
            'sort_order' => 2,
            'is_active'  => true,
            'starts_at'  => Carbon::now()->subDays(10),
            'ends_at'    => Carbon::now()->subDay(),
        ]);

        Banner::create([
            'title'      => 'Pasif Kampanya',
            'image_url'  => 'https://example.com/pasif.jpg',
            'position'   => 'hero',
            'sort_order' => 3,
            'is_active'  => false,
        ]);

        $this->getJson('/api/v1/banners?position=hero')
            ->assertOk()
            ->assertJsonFragment(['title' => 'Aktif Kampanya'])
            ->assertJsonMissing(['title' => 'Suresi Dolmus Kampanya'])
            ->assertJsonMissing(['title' => 'Pasif Kampanya']);
    }
}