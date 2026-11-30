<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Requests\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use App\Services\AuthService;
use App\Traits\ApiResponse;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;

class AuthController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly AuthService $authService
    ) {}

    public function register(RegisterRequest $request)
    {
        $result = $this->authService->register($request->validated());

        return $this->success([
            'user'  => new UserResource($result['user']),
            'token' => $result['token'],
        ], 'Kayıt başarıyla oluşturuldu.', 201);
    }

    public function login(LoginRequest $request)
    {
        try {
            $result = $this->authService->login($request->validated());

            return $this->success([
                'user'  => new UserResource($result['user']),
                'token' => $result['token'],
            ], 'Giriş başarıyla yapıldı.', 200);
        } catch (AuthenticationException $e) {
            return $this->error($e->getMessage(), 401);
        }
    }

    public function logout(Request $request)
    {
        $this->authService->logout($request->user());

        return $this->success(null, 'Çıkış başarıyla yapıldı.');
    }

    public function forgotPassword(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email|exists:users,email',
        ]);

        $this->authService->sendPasswordResetCode($validated['email']);

        return $this->success(
            null,
            'Şifre sıfırlama bağlantısı/kodu e-posta adresinize gönderildi.'
        );
    }

    public function resetPassword(Request $request)
    {
        $validated = $request->validate([
            'email'    => 'required|email|exists:users,email',
            'token'    => 'required|string',
            'password' => 'required|string|min:6|confirmed',
        ]);

        try {
            $this->authService->resetPassword(
                $validated['email'],
                $validated['token'],
                $validated['password']
            );

            return $this->success(null, 'Şifreniz başarıyla güncellendi. Lütfen tekrar giriş yapın.');
        } catch (\InvalidArgumentException|\RuntimeException $e) {
            return $this->error($e->getMessage(), 400);
        }
    }

    public function sendVerificationEmail(Request $request)
    {
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            return $this->success(
                ['user' => new UserResource($user)],
                'E-posta adresiniz zaten doğrulanmış.'
            );
        }

        $this->authService->sendVerificationCode($user);

        return $this->success(null, 'E-posta doğrulama kodu gönderildi.');
    }

    public function verifyEmail(Request $request)
    {
        $validated = $request->validate([
            'code' => 'required|string|size:6',
        ]);

        try {
            $verifiedUser = $this->authService->verifyEmail($request->user(), $validated['code']);

            return $this->success([
                'user' => new UserResource($verifiedUser),
            ], 'E-posta adresiniz başarıyla doğrulandı.');
        } catch (\InvalidArgumentException $e) {
            return $this->error($e->getMessage(), 422);
        }
    }

    public function updateProfile(UpdateProfileRequest $request)
    {
        $updatedUser = $this->authService->updateProfile($request->user(), $request->validated());

        return $this->success([
            'user' => new UserResource($updatedUser),
        ], 'Profil bilgileri güncellendi.');
    }
}