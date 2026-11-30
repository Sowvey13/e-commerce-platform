<?php

namespace App\Services\Shipping;

class ShippingCalculator
{
    public function __construct(
        private readonly ShippingStrategyInterface $strategy
    ) {}

    public function calculateFee(float $discountedSubtotal): float
    {
        return $this->strategy->calculate($discountedSubtotal);
    }
}