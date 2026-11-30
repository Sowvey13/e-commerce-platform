<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;

class AuthService
{
    /**
     * @return array{user: User, token: string}
     */
    public function register(array $data): array
    {
        $user = User::create([
            'name'     => $data['name'],
            'email'    => $data['email'],
            'password' => Hash::make($data['password']),
            'role'     => 'customer',
        ]);

        $token = $user->createToken('auth_token')->plainTextToken;

        return [
            'user'  => $user,
            'token' => $token,
        ];
    }

    /**
     * @return array{user: User, token: string}
     */
    public function login(array $credentials): array
    {
        if (!Auth::attempt($credentials)) {
            throw new AuthenticationException('Girdiğiniz bilgiler hatalı.');
        }

        /** @var User $user */
        $user = Auth::user();
        $token = $user->createToken('auth_token')->plainTextToken;

        return [
            'user'  => $user,
            'token' => $token,
        ];
    }

    public function logout(?User $user): void
    {
        $token = $user?->currentAccessToken();

        if ($token instanceof PersonalAccessToken) {
            $token->delete();
        } elseif ($token && method_exists($token, 'delete')) {
            $token->delete();
        } elseif ($user && isset($token->id)) {
            $user->tokens()->where('id', $token->id)->delete();
        }
    }

    public function sendPasswordResetCode(string $email): void
    {
        $plainToken = Str::random(64);

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $email],
            [
                'token'      => Hash::make($plainToken),
                'created_at' => Carbon::now(),
            ]
        );

        Mail::raw(
            "Şifre sıfırlama kodunuz / token'ınız:\n\n{$plainToken}\n\nBu kod 60 dakika geçerlidir.",
            function ($message) use ($email) {
                $message->to($email)
                    ->subject('Şifre Sıfırlama Talebi');
            }
        );
    }

    public function resetPassword(string $email, string $token, string $newPassword): void
    {
        $record = DB::table('password_reset_tokens')
            ->where('email', $email)
            ->first();

        if (!$record || !Hash::check($token, $record->token)) {
            throw new \InvalidArgumentException('Geçersiz veya hatalı şifre sıfırlama kodu.');
        }

        $isExpired = Carbon::parse($record->created_at)->addMinutes(60)->isPast();
        if ($isExpired) {
            DB::table('password_reset_tokens')->where('email', $email)->delete();
            throw new \RuntimeException('Şifre sıfırlama kodunun süresi dolmuş.');
        }

        $user = User::where('email', $email)->firstOrFail();
        $user->update([
            'password' => Hash::make($newPassword),
        ]);

        DB::table('password_reset_tokens')->where('email', $email)->delete();
        $user->tokens()->delete();
    }

    public function updateProfile(User $user, array $data): User
    {
        $user->update($data);

        return $user->fresh();
    }
}