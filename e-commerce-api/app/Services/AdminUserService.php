<?php

namespace App\Services;

use App\Http\Resources\OrderResource;
use App\Http\Resources\UserResource;
use App\Models\Order;
use App\Models\User;
use Illuminate\Database\Eloquent\ModelNotFoundException;

class AdminUserService
{
    public function listUsers(array $filters): array
    {
        $query = User::query();

        if (!empty($filters['role'])) {
            $query->where('role', trim((string) $filters['role']));
        }

        if (!empty($filters['search'])) {
            $search = trim((string) $filters['search']);
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                    ->orWhere('email', 'like', '%' . $search . '%');
            });
        }

        $paginator = $query->latest()->paginate(15);

        return [
            'items' => UserResource::collection($paginator->items()),
            'meta'  => [
                'current_page' => $paginator->currentPage(),
                'last_page'    => $paginator->lastPage(),
                'per_page'     => $paginator->perPage(),
                'total'        => $paginator->total(),
            ],
        ];
    }

    public function getUserOrders(int|string $userId): array
    {
        $targetUser = User::find($userId);

        if (!$targetUser) {
            throw new ModelNotFoundException('Kullanıcı bulunamadı.');
        }

        $orders = Order::with('items.product', 'address')
            ->where('user_id', $targetUser->id)
            ->latest()
            ->get();

        return [
            'user'   => new UserResource($targetUser),
            'orders' => OrderResource::collection($orders),
        ];
    }
}