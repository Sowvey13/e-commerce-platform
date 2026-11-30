<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\AdminUserService;
use App\Traits\ApiResponse;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;

class AdminUserController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly AdminUserService $adminUserService
    ) {}

    public function index(Request $request)
    {
        $user = $request->user();

        if (!$user || $user->role !== 'admin') {
            return $this->error('Bu işlem için yetkiniz bulunmuyor.', 403);
        }

        $payload = $this->adminUserService->listUsers($request->query());

        return $this->success($payload, 'Kullanıcılar başarıyla listelendi.');
    }

    public function orders(Request $request, $id)
    {
        $authUser = $request->user();

        if (!$authUser || $authUser->role !== 'admin') {
            return $this->error('Bu işlem için yetkiniz bulunmuyor.', 403);
        }

        try {
            $payload = $this->adminUserService->getUserOrders($id);

            return $this->success($payload, 'Kullanıcı siparişleri başarıyla getirildi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }
}