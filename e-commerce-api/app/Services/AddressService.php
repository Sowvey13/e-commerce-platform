<?php

namespace App\Services;

use App\Models\Address;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\DB;

class AddressService
{
    public function listForUser(int $userId): Collection
    {
        return Address::where('user_id', $userId)->latest()->get();
    }

    public function findForUserOrFail(int $userId, int|string $addressId): Address
    {
        $address = Address::where('user_id', $userId)->where('id', $addressId)->first();

        if (!$address) {
            throw new ModelNotFoundException('Adres bulunamadı.');
        }

        return $address;
    }

    public function createForUser(int $userId, array $data): Address
    {
        return DB::transaction(function () use ($userId, $data) {
            if (!empty($data['is_default']) && $data['is_default'] === true) {
                Address::where('user_id', $userId)->update(['is_default' => false]);
            } else {
                $hasAddress = Address::where('user_id', $userId)->exists();
                if (!$hasAddress) {
                    $data['is_default'] = true;
                }
            }

            return Address::create([
                'user_id' => $userId,
                ...$data,
            ]);
        });
    }

    public function updateForUser(int $userId, int|string $addressId, array $data): Address
    {
        return DB::transaction(function () use ($userId, $addressId, $data) {
            $address = $this->findForUserOrFail($userId, $addressId);

            if (!empty($data['is_default']) && $data['is_default'] === true) {
                Address::where('user_id', $userId)->update(['is_default' => false]);
            }

            $address->update($data);

            return $address->fresh();
        });
    }

    public function deleteForUser(int $userId, int|string $addressId): void
    {
        $address = $this->findForUserOrFail($userId, $addressId);
        $address->delete();
    }
}