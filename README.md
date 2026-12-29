# BookStore Web

`Microservices771` içindeki **BookStoreAPI** servisi için geliştirilmiş, Docker düzeninin dışında çalışan **Next.js (JavaScript / App Router / Tailwind CSS)** web uygulaması.

## Özellikler

- **Tam CRUD:** Kitap listeleme (`GET`), tekil detay doğrulama (`GET /{id}`), yeni kitap ekleme (`POST`), düzenleme (`PUT`) ve onaylı silme (`DELETE`).
- **Arama, Filtreleme ve Sıralama:** Kitap adı, yazar, kategori veya ObjectId ile canlı arama; kategori bazlı filtreleme; başlık veya menüden çoklu sıralama ve anlık katalog özeti.
- **CORS'suz Gateway Proxy:** Next.js Route Handler katmanı (`/api/books`, `/api/books/[id]`, `/api/health`) üzerinden Ocelot Gateway (`http://localhost:5000`) ile haberleşir; ObjectId format ve alan doğrulamasını sunucu tarafında da yapar.
- **Yumuşak Pastel Gündüz / Gece Teması:** Sistem temasını takip eden, FOUC önlemeli ve düşük göz yorgunluğuna sahip pastel aydınlık/karanlık geçişli arayüz.

## Çalıştırma

1. Arka uç servislerinin (`Microservices771`) Docker üzerinde çalıştığından emin olun (`http://localhost:5000`).
2. Gerekirse `.env.local` içindeki `GATEWAY_URL` adresini güncelleyin (varsayılan: `http://localhost:5000`).
3. Uygulamayı başlatın:

```bash
npm run dev
```

Tarayıcıda `http://localhost:3000` adresini açın.
