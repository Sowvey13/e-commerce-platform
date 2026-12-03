# E-Commerce Platform (MVP)

API tabanlı e-ticaret MVP projesi. Backend (`e-commerce-api`) Laravel REST API olarak, `storefront` ve `admin` ise ayrı React/Vite uygulamaları olarak çalışır ve Docker Compose ile orkestre edilir.

## Proje Yapısı

- `e-commerce-api/`: Laravel backend (REST API, Sanctum auth, sepet, adres, sipariş, fake ödeme, kupon, kampanya banner, blog/sayfa, yorum/favori, admin endpoints, feature testler)
- `storefront/`: Müşteri arayüzü (ürün vitrini, arama/filtreleme, varyant/görsel detay, yorum & favoriler, misafir ve üye sepeti, kuponlu checkout, adres yönetimi, siparişlerim, fake ödeme ve iptal, blog & statik sayfalar)
- `admin/`: Yönetim paneli (ürün, kategori, banner, kupon, blog, statik sayfa, kullanıcı listesi, kullanıcı sipariş geçmişi ve sipariş durum güncelleme)

## Gereksinimler

- Docker & Docker Compose
- Node.js 18+ & npm (yerel/ayrı çalıştırma senaryoları için)

## Kurulum ve Çalıştırma

Tüm adımlar proje ana dizininden (`e-commerce-platform`) yürütülür:

1. Ortam dosyasını oluştur:
   - `cp .env.example .env`
2. Konteynerleri ayağa kaldır:
   - `docker compose up -d`
3. Gerekirse uygulama anahtarı üret ve veritabanını sıfırdan kurup seed'le:
   - `docker compose exec api php artisan key:generate`
   - `docker compose exec api php artisan migrate:fresh --seed`

## Yerel Geliştirme Adresleri

- **Backend API:** `http://localhost:8080`
- **Storefront:** `http://localhost:5175`
- **Admin Panel:** `http://localhost:5174`
- **MySQL (dış port):** `localhost:3307`

## Örnek Seed Kullanıcıları

- **Admin:** `admin@example.com` / `123456`
- **Müşteri:** `customer@example.com` / `123456`

## Testleri Çalıştırma

- `docker compose exec api php artisan test`