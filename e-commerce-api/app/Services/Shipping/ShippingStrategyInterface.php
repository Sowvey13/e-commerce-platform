<?php

namespace App\Services\Shipping;

interface ShippingStrategyInterface
{
    public function calculate(float $discountedSubtotal): float;
}