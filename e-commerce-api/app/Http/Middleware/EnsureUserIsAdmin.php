<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsAdmin
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();
        $allowedRoles = $roles !== [] ? $roles : ['admin'];

        if (!$user || !in_array($user->role, $allowedRoles, true)) {
            return response()->json([
                'status'  => false,
                'message' => 'Bu işlem için yetkiniz bulunmuyor.',
                'data'    => null,
            ], 403);
        }

        return $next($request);
    }
}