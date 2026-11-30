<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="UTF-8">
    <title>Siparişiniz Alındı</title>
</head>
<body>
    <h2>Siparişiniz Oluşturuldu (#{{ $order->id }})</h2>
    <p>Sipariş durumunuz: <strong>{{ $order->status }}</strong></p>
    <p>Ara Toplam: {{ number_format((float) $order->subtotal_amount, 2) }} TL</p>
    <p>İndirim: {{ number_format((float) $order->discount_amount, 2) }} TL</p>
    <p>Kargo: {{ number_format((float) $order->shipping_fee, 2) }} TL</p>
    <p><strong>Genel Toplam: {{ number_format((float) $order->total_amount, 2) }} TL</strong></p>
</body>
</html>