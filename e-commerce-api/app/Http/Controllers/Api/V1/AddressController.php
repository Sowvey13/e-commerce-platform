<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreAddressRequest;
use App\Http\Requests\UpdateAddressRequest;
use App\Http\Resources\AddressResource;
use App\Services\AddressService;
use App\Traits\ApiResponse;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\Auth;

class AddressController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly AddressService $addressService
    ) {}

    public function index()
    {
        $addresses = $this->addressService->listForUser((int) Auth::id());

        if ($addresses->isEmpty()) {
            return $this->success([], 'Henüz kayıtlı bir adresiniz bulunmuyor.');
        }

        return $this->success(AddressResource::collection($addresses), 'Adresler başarıyla listelendi.');
    }

    public function store(StoreAddressRequest $request)
    {
        $address = $this->addressService->createForUser((int) Auth::id(), $request->validated());

        return $this->success(new AddressResource($address), 'Adres başarıyla eklendi.', 201);
    }

    public function show($id)
    {
        try {
            $address = $this->addressService->findForUserOrFail((int) Auth::id(), $id);

            return $this->success(new AddressResource($address), 'Adres detayı getirildi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }

    public function update(UpdateAddressRequest $request, $id)
    {
        try {
            $address = $this->addressService->updateForUser((int) Auth::id(), $id, $request->validated());

            return $this->success(new AddressResource($address), 'Adres başarıyla güncellendi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }

    public function destroy($id)
    {
        try {
            $this->addressService->deleteForUser((int) Auth::id(), $id);

            return $this->success(null, 'Adres başarıyla silindi.');
        } catch (ModelNotFoundException $e) {
            return $this->error($e->getMessage(), 404);
        }
    }
}