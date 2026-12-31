<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $passwordHash = Hash::make('123456');

        $usersData = [
            ['email' => 'admin@example.com', 'name' => 'Admin Kullanıcı', 'role' => 'admin'],
            ['email' => 'editor@example.com', 'name' => 'Editör Kullanıcı', 'role' => 'editor'],
            ['email' => 'customer@example.com', 'name' => 'Müşteri Kullanıcı', 'role' => 'customer'],
            ['email' => 'selin.yilmaz@example.com', 'name' => 'Selin Yılmaz', 'role' => 'customer'],
            ['email' => 'kerem.demir@example.com', 'name' => 'Kerem Demir', 'role' => 'customer'],
            ['email' => 'ece.kaya@example.com', 'name' => 'Ece Kaya', 'role' => 'customer'],
            ['email' => 'mert.arslan@example.com', 'name' => 'Mert Arslan', 'role' => 'customer'],
        ];

        foreach ($usersData as $item) {
            User::updateOrCreate(
                ['email' => $item['email']],
                [
                    'name'     => $item['name'],
                    'password' => $passwordHash,
                    'role'     => $item['role'],
                ]
            );
        }
    }
}