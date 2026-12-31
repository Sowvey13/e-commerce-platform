<?php

namespace Database\Seeders;

use App\Models\Address;
use App\Models\User;
use Illuminate\Database\Seeder;

class AddressSeeder extends Seeder
{
    public function run(): void
    {
        $addressesData = [
            [
                'user_email'   => 'customer@example.com',
                'title'        => 'Ev',
                'address_line' => 'Örnek Mah. Cumhuriyet Cad. No:10 Daire:2',
                'district'     => 'Kadıköy',
                'city'         => 'İstanbul',
                'postal_code'  => '34710',
                'is_default'   => true,
            ],
            [
                'user_email'   => 'selin.yilmaz@example.com',
                'title'        => 'Ev',
                'address_line' => 'Osmaniye Mah. İncirli Cad. No:24 Daire:5',
                'district'     => 'Bakırköy',
                'city'         => 'İstanbul',
                'postal_code'  => '34146',
                'is_default'   => true,
            ],
            [
                'user_email'   => 'kerem.demir@example.com',
                'title'        => 'Ofis',
                'address_line' => 'Esentepe Mah. Büyükdere Cad. No:108',
                'district'     => 'Şişli',
                'city'         => 'İstanbul',
                'postal_code'  => '34394',
                'is_default'   => true,
            ],
            [
                'user_email'   => 'ece.kaya@example.com',
                'title'        => 'Ev',
                'address_line' => 'Kızılay Mah. Atatürk Bulvarı No:45',
                'district'     => 'Çankaya',
                'city'         => 'Ankara',
                'postal_code'  => '06420',
                'is_default'   => true,
            ],
            [
                'user_email'   => 'mert.arslan@example.com',
                'title'        => 'Ev',
                'address_line' => 'Alsancak Mah. Kıbrıs Şehitleri Cad. No:71',
                'district'     => 'Konak',
                'city'         => 'İzmir',
                'postal_code'  => '35220',
                'is_default'   => true,
            ],
        ];

        $users = User::whereIn('email', array_column($addressesData, 'user_email'))
            ->get()
            ->keyBy('email');

        foreach ($addressesData as $addr) {
            $user = $users->get($addr['user_email']);
            if (!$user) {
                continue;
            }

            Address::updateOrCreate(
                [
                    'user_id' => $user->id,
                    'title'   => $addr['title'],
                ],
                [
                    'address_line' => $addr['address_line'],
                    'district'     => $addr['district'],
                    'city'         => $addr['city'],
                    'postal_code'  => $addr['postal_code'],
                    'is_default'   => $addr['is_default'],
                ]
            );
        }
    }
}