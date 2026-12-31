<?php

use App\Http\Controllers\Api\V1\AddressController;
use App\Http\Controllers\Api\V1\AdminDashboardController;
use App\Http\Controllers\Api\V1\AdminUserController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\BlogPostController;
use App\Http\Controllers\Api\V1\CampaignBannerController;
use App\Http\Controllers\Api\V1\CartController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\CouponController;
use App\Http\Controllers\Api\V1\FavoriteController;
use App\Http\Controllers\Api\V1\OrderController;
use App\Http\Controllers\Api\V1\ProductController;
use App\Http\Controllers\Api\V1\ProductReviewController;
use App\Http\Controllers\Api\V1\ProductVariantController;
use App\Http\Controllers\Api\V1\StaticPageController;
use App\Http\Controllers\Api\V1\StorefrontSectionController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->prefix('v1')->group(function () {
    Route::get('/user', fn (Request $request) =>$request->user());

    Route::post('/logout', [AuthController::class, 'logout']);
    Route::patch('/profile', [AuthController::class, 'updateProfile']);
    Route::post('/email/verification-notification', [AuthController::class, 'sendVerificationEmail']);
    Route::post('/email/verify', [AuthController::class, 'verifyEmail']);

    Route::apiResource('addresses', AddressController::class);

    Route::middleware('verified.email')->group(function () {
        Route::get('/favorites', [FavoriteController::class, 'index']);
        Route::post('/favorites', [FavoriteController::class, 'store']);
        Route::delete('/favorites/{productId}', [FavoriteController::class, 'destroy']);
        Route::post('/favorites/{productId}/move-to-cart', [FavoriteController::class, 'moveToCart']);

        Route::post('/products/{productId}/reviews', [ProductReviewController::class, 'store']);
        Route::delete('/products/{productId}/reviews', [ProductReviewController::class, 'destroy']);

        Route::apiResource('orders', OrderController::class)->only(['index', 'show', 'store']);
        Route::patch('/orders/{id}/cancel', [OrderController::class, 'cancel']);
        Route::post('/orders/{id}/pay', [OrderController::class, 'pay']);
    });

    Route::middleware('admin:admin,editor')->group(function () {
        Route::get('/admin/dashboard', [AdminDashboardController::class, 'index']);

        Route::get('/admin/storefront-sections', [StorefrontSectionController::class, 'index']);
        Route::post('/storefront-sections', [StorefrontSectionController::class, 'store']);
        Route::match(['put', 'patch'], '/storefront-sections/{id}', [StorefrontSectionController::class, 'update']);

        Route::apiResource('products', ProductController::class)->only(['store', 'update']);
        Route::apiResource('categories', CategoryController::class)->only(['store', 'update']);

        Route::get('/products/{productId}/variants', [ProductVariantController::class, 'index']);
        Route::post('/products/{productId}/variants', [ProductVariantController::class, 'store']);
        Route::get('/variants/{variantId}', [ProductVariantController::class, 'show']);
        Route::match(['put', 'patch'], '/variants/{variantId}', [ProductVariantController::class, 'update']);
        Route::delete('/variants/{variantId}', [ProductVariantController::class, 'destroy']);

        Route::get('/admin/posts', [BlogPostController::class, 'adminIndex']);
        Route::post('/posts', [BlogPostController::class, 'store']);
        Route::match(['put', 'patch'], '/posts/{id}', [BlogPostController::class, 'update']);

        Route::get('/admin/pages', [StaticPageController::class, 'adminIndex']);
        Route::post('/pages', [StaticPageController::class, 'store']);
        Route::match(['put', 'patch'], '/pages/{id}', [StaticPageController::class, 'update']);

        Route::get('/admin/banners', [CampaignBannerController::class, 'adminIndex']);
        Route::post('/banners', [CampaignBannerController::class, 'store']);
        Route::match(['put', 'patch'], '/banners/{id}', [CampaignBannerController::class, 'update']);

        Route::get('/admin/coupons', [CouponController::class, 'adminIndex']);
        Route::match(['put', 'patch'], '/coupons/{id}', [CouponController::class, 'update']);
    });

    Route::middleware('admin:admin')->group(function () {
        Route::delete('/storefront-sections/{id}', [StorefrontSectionController::class, 'destroy']);

        Route::apiResource('products', ProductController::class)->only(['destroy']);
        Route::apiResource('categories', CategoryController::class)->only(['destroy']);

        Route::post('/coupons', [CouponController::class, 'store']);
        Route::delete('/coupons/{id}', [CouponController::class, 'destroy']);

        Route::delete('/posts/{id}', [BlogPostController::class, 'destroy']);
        Route::delete('/pages/{id}', [StaticPageController::class, 'destroy']);
        Route::delete('/banners/{id}', [CampaignBannerController::class, 'destroy']);

        Route::patch('/orders/{id}/status', [OrderController::class, 'updateStatus']);

        Route::get('/admin/users', [AdminUserController::class, 'index']);
        Route::get('/admin/users/{id}/orders', [AdminUserController::class, 'orders']);
    });

    Route::post('/cart/merge', [CartController::class, 'merge'])
        ->middleware('throttle:20,1');
});

Route::prefix('v1')->group(function () {
    Route::get('/storefront-sections', [StorefrontSectionController::class, 'index']);

    Route::apiResource('products', ProductController::class)->only(['index', 'show']);
    Route::get('/products/{productId}/reviews', [ProductReviewController::class, 'index']);
    Route::apiResource('categories', CategoryController::class)->only(['index', 'show']);

    Route::get('/posts', [BlogPostController::class, 'index']);
    Route::get('/posts/{slug}', [BlogPostController::class, 'show']);

    Route::get('/pages', [StaticPageController::class, 'index']);
    Route::get('/pages/{slug}', [StaticPageController::class, 'show']);

    Route::get('/banners', [CampaignBannerController::class, 'index']);

    Route::get('/coupons', [CouponController::class, 'index']);
    Route::post('/coupons/preview', [CouponController::class, 'preview'])
        ->middleware('throttle:30,1');

    Route::prefix('cart')->middleware('throttle:60,1')->group(function () {
        Route::get('/', [CartController::class, 'index']);
        Route::post('/', [CartController::class, 'store']);
        Route::patch('/{productId}', [CartController::class, 'update']);
        Route::delete('/{productId}', [CartController::class, 'destroy']);
    });

    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:15,1');
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:5,1');
    Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:10,1');
});