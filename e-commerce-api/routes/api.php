<?php

use App\Http\Controllers\Api\V1\AddressController;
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
use App\Http\Controllers\Api\V1\StaticPageController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->prefix('v1')->group(function () {
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    Route::post('/logout', [AuthController::class, 'logout']);
    Route::patch('/profile', [AuthController::class, 'updateProfile']);

    Route::apiResource('addresses', AddressController::class);

    Route::get('/favorites', [FavoriteController::class, 'index']);
    Route::post('/favorites', [FavoriteController::class, 'store']);
    Route::delete('/favorites/{productId}', [FavoriteController::class, 'destroy']);
    Route::post('/favorites/{productId}/move-to-cart', [FavoriteController::class, 'moveToCart']);

    Route::post('/products/{productId}/reviews', [ProductReviewController::class, 'store']);
    Route::delete('/products/{productId}/reviews', [ProductReviewController::class, 'destroy']);

    Route::post('/coupons', [CouponController::class, 'store'])->middleware('admin');

    Route::get('/admin/posts', [BlogPostController::class, 'adminIndex'])->middleware('admin');
    Route::post('/posts', [BlogPostController::class, 'store'])->middleware('admin');
    Route::patch('/posts/{id}', [BlogPostController::class, 'update'])->middleware('admin');
    Route::delete('/posts/{id}', [BlogPostController::class, 'destroy'])->middleware('admin');

    Route::get('/admin/pages', [StaticPageController::class, 'adminIndex'])->middleware('admin');
    Route::post('/pages', [StaticPageController::class, 'store'])->middleware('admin');
    Route::patch('/pages/{id}', [StaticPageController::class, 'update'])->middleware('admin');
    Route::delete('/pages/{id}', [StaticPageController::class, 'destroy'])->middleware('admin');

    Route::get('/admin/banners', [CampaignBannerController::class, 'adminIndex'])->middleware('admin');
    Route::post('/banners', [CampaignBannerController::class, 'store'])->middleware('admin');
    Route::patch('/banners/{id}', [CampaignBannerController::class, 'update'])->middleware('admin');
    Route::delete('/banners/{id}', [CampaignBannerController::class, 'destroy'])->middleware('admin');

    Route::apiResource('orders', OrderController::class)->only(['index', 'show', 'store']);
    Route::patch('/orders/{id}/cancel', [OrderController::class, 'cancel']);
    Route::post('/orders/{id}/pay', [OrderController::class, 'pay']);
    Route::patch('/orders/{id}/status', [OrderController::class, 'updateStatus'])
        ->middleware('admin');

    Route::post('/cart/merge', [CartController::class, 'merge']);

    Route::get('/admin/users', [AdminUserController::class, 'index'])
        ->middleware('admin');
    Route::get('/admin/users/{id}/orders', [AdminUserController::class, 'orders'])
        ->middleware('admin');
});

Route::prefix('v1')->group(function () {
    Route::apiResource('products', ProductController::class);
    Route::get('/products/{productId}/reviews', [ProductReviewController::class, 'index']);
    Route::apiResource('categories', CategoryController::class);

    Route::get('/posts', [BlogPostController::class, 'index']);
    Route::get('/posts/{slug}', [BlogPostController::class, 'show']);

    Route::get('/pages', [StaticPageController::class, 'index']);
    Route::get('/pages/{slug}', [StaticPageController::class, 'show']);

    Route::get('/banners', [CampaignBannerController::class, 'index']);

    Route::get('/coupons', [CouponController::class, 'index']);
    Route::post('/coupons/preview', [CouponController::class, 'preview']);

    Route::prefix('cart')->group(function () {
        Route::get('/', [CartController::class, 'index']);
        Route::post('/', [CartController::class, 'store']);
        Route::patch('/{productId}', [CartController::class, 'update']);
        Route::delete('/{productId}', [CartController::class, 'destroy']);
    });

    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);

    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('/reset-password', [AuthController::class, 'resetPassword']);
});