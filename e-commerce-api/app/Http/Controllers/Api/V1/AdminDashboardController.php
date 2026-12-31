<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Banner;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Page;
use App\Models\Post;
use App\Models\Product;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Support\Facades\Schema;

class AdminDashboardController extends Controller
{
    use ApiResponse;

    public function index()
    {
        $productsTotal = Product::count();
        $productsActive = Schema::hasColumn('products', 'status')
            ? Product::where('status', 'active')->count()
            : Product::where('is_active', true)->count();

        $ordersTotal = Order::count();
        $ordersPending = Schema::hasColumn('orders', 'status')
            ? Order::whereIn('status', ['pending', 'processing'])->count()
            : 0;

        $revenueTotal = 0.0;
        if (Schema::hasColumn('orders', 'total_amount')) {
            $revenueQuery = Order::query();

            if (Schema::hasColumn('orders', 'status')) {
                $revenueQuery->whereNotIn('status', ['cancelled', 'canceled', 'refunded']);
            }

            if (Schema::hasColumn('orders', 'payment_status')) {
                $revenueQuery->where('payment_status', 'paid');
            } elseif (Schema::hasColumn('orders', 'status')) {
                $revenueQuery->whereIn('status', ['paid', 'processing', 'shipped', 'delivered']);
            }

            $revenueTotal = (float) $revenueQuery->sum('total_amount');
        }

        $usersTotal = User::count();

        $couponsActive = Schema::hasColumn('coupons', 'status')
            ? Coupon::where('status', 'active')->count()
            : Coupon::where('is_active', true)->count();

        $bannersActive = Schema::hasColumn('banners', 'status')
            ? Banner::where('status', 'active')->count()
            : Banner::where('is_active', true)->count();

        $postsPublished = Schema::hasColumn('posts', 'status')
            ? Post::where('status', 'active')->count()
            : Post::count();

        $pagesTotal = Page::count();
        $categoriesTotal = Category::count();

        $recentOrders = Order::query()
            ->with('user:id,name,email')
            ->latest('id')
            ->limit(5)
            ->get();

        $lowStockProducts = Product::query()
            ->where('stock', '<=', 5)
            ->orderBy('stock')
            ->orderByDesc('id')
            ->limit(5)
            ->get(['id', 'name', 'slug', 'stock', 'price', 'status', 'is_active']);

        return $this->success([
            'metrics' => [
                'products_total'   => $productsTotal,
                'products_active'  => $productsActive,
                'categories_total' => $categoriesTotal,
                'orders_total'     => $ordersTotal,
                'orders_pending'   => $ordersPending,
                'revenue_total'    => round($revenueTotal, 2),
                'users_total'      => $usersTotal,
                'coupons_active'   => $couponsActive,
                'banners_active'   => $bannersActive,
                'posts_published'  => $postsPublished,
                'pages_total'      => $pagesTotal,
            ],
            'recent_orders'      => $recentOrders,
            'low_stock_products' => $lowStockProducts,
        ], 'Dashboard verileri getirildi.');
    }
}