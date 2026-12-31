<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'              => $this->id,
            'user_id'         => $this->user_id,
            'address_id'      => $this->address_id,
            'coupon_code'     => $this->coupon_code,
            'subtotal_amount' => (float) ($this->subtotal_amount ?? $this->total_amount),
            'discount_amount' => (float) ($this->discount_amount ?? 0),
            'shipping_fee'    => (float) ($this->shipping_fee ?? 0),
            'total_amount'    => (float) $this->total_amount,
            'status'          => $this->status,
            'payment_status'  => $this->payment_status ?? ($this->status === 'paid' ? 'paid' : 'unpaid'),
            'payment_method'  => $this->payment_method,
            'paid_at'         => $this->formatDate($this->paid_at),
            'address'         => new AddressResource($this->whenLoaded('address')),
            'items'           => $this->whenLoaded('items', function () {
                return $this->items->map(function ($item) {
                    return [
                        'id'                 => $item->id,
                        'product_id'         => $item->product_id,
                        'product_variant_id' => $item->product_variant_id,
                        'product_name'       => $item->product_name,
                        'variant_name'       => $item->variant_name,
                        'unit_price'         => (float) $item->unit_price,
                        'quantity'           => (int) $item->quantity,
                        'line_total'         => round((float) $item->unit_price * (int) $item->quantity, 2),
                        'product'            => $item->relationLoaded('product') && $item->product
                            ? new ProductResource($item->product)
                            : null,
                    ];
                });
            }),
            'created_at'      => $this->formatDate($this->created_at),
        ];
    }

    private function formatDate(mixed $value): ?string
    {
        if (!$value) {
            return null;
        }

        if ($value instanceof \DateTimeInterface) {
            return $value->format(\DateTimeInterface::ATOM);
        }

        return (string) $value;
    }
}