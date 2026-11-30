<?php

namespace App\Services\Shipping;

class FreeAboveThresholdShippingStrategy implements ShippingStrategyInterface
{
    public function __construct(
        private readonly float $freeThreshold = 1000.00,
        private readonly float $flatFee = 49.90
    ) {}

    public function calculate(float $discountedSubtotal): float
    {
        if ($discountedSubtotal <= 0) {
            return 0.0;
        }

        return $discountedSubtotal >= $this->freeThreshold
            ? 0.0
            : round($this->flatFee, 2);
    }
}