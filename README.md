# E-Commerce Platform (MVP)

API tabanlı e-ticaret MVP projesi. Backend (`e-commerce-api`) Laravel REST API olarak, `storefront` ve `admin` ise ayrı React/Vite uygulamaları olarak çalışır ve Docker Compose ile orkestre edilir.

## Proje Yapısı

- `e-commerce-api/`: Laravel backend (REST API, Sanctum auth, sepet, adres, sipariş, sahte ödeme, kupon, kampanya banner, blog/sayfa, yorum/favori, admin uç noktaları, feature testler)
- `storefront/`: Müşteri arayüzü (ürün vitrini, arama/filtreleme, varyant ve görsel detay, yorum ve favoriler, misafir ve üye sepeti, kuponlu checkout, adres yönetimi, siparişlerim, sahte ödeme ve iptal, blog ve statik sayfalar)
- `admin/`: Yönetim paneli (ürün, kategori, banner, kupon, blog, statik sayfa, kullanıcı listesi, kullanıcı sipariş geçmişi ve sipariş durum güncelleme)

## Gereksinimler

- Docker ve Docker Compose (makinede ayrıca PHP veya Composer kurulumu gerekmez)

## Sıfırdan Kurulum ve Çalıştırma

Repoyu klonladıktan sonra tüm komutları proje kök dizininden sırasıyla çalıştır:

1. Backend ortam dosyasını oluştur:
```bash
cp e-commerce-api/.env.example e-commerce-api/.env
```

2. İmajları derle ve servisleri ayağa kaldır (bağımlılıklar Docker içinde kurulur):
```bash
docker compose up -d --build
```

3. Uygulama anahtarını (`APP_KEY`) üret:
```bash
docker compose exec api php artisan key:generate
```

4. Veritabanı tablolarını oluştur ve başlangıç verilerini (seed) yükle:
```bash
docker compose exec api php artisan migrate:fresh --seed
```

## Yerel Adresler

- **Backend API:** `http://localhost:8080`
- **Storefront:** `http://localhost:5175`
- **Admin Panel:** `http://localhost:5174`
- **MySQL (dış port):** `localhost:3307`

## Örnek Seed Kullanıcıları

- **Admin:** `admin@example.com` / `123456`
- **Müşteri:** `customer@example.com` / `123456`

## Testleri Çalıştırma

```bash
docker compose exec api php artisan test
```