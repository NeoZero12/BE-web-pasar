# Splendid Admin API

Backend REST TypeScript untuk panel `splendid-admin`, dibuat dengan Express. API mendukung autentikasi admin, sesi Bearer, dan CRUD data pada MySQL/MariaDB.

## Menyiapkan MySQL dan login lokal

```powershell
Set-Location .\BE
Copy-Item .env.example .env
# Atur ADMIN_PASSWORD, AUTH_TOKEN_SECRET, serta DB_HOST/DB_PORT/DB_USER/DB_PASSWORD di .env
npm ci
npm run dev
```

Jalankan MySQL/MariaDB di laptop terlebih dahulu. Dengan konfigurasi contoh, backend terhubung ke `127.0.0.1:3306` dan memakai database `pasar_splendid`. Saat backend pertama kali berjalan, backend membuat database bila belum ada, menerapkan `database/schema.sql`, lalu membuat akun login awal dari `ADMIN_EMAIL` dan `ADMIN_PASSWORD`. Akun MySQL perlu memiliki izin membuat database dan tabel. Kata sandi admin disimpan sebagai hash scrypt di tabel `admin_users`; gunakan email dan kata sandi dari `.env` untuk masuk. API berjalan di `http://localhost:4000/api`.

Untuk MySQL dengan kata sandi root, isi `DB_PASSWORD` di `.env`. Jika layanan MySQL Anda memakai nama database lain, ubah `DB_NAME`. Jangan memakai `.env.example` sebagai tempat menyimpan kata sandi asli.

## Database bersama dengan aplikasi Flutter

MySQL/MariaDB menjadi satu-satunya sumber data untuk panel admin dan aplikasi Flutter. Panel admin membuat, mengubah, dan menghapus data melalui endpoint `/api/data/*` yang memerlukan sesi admin. Flutter hanya membaca endpoint `/api/public/*`, yang dibatasi ke katalog publik: `flowers`, `birds`, `fish`, `pets`, `supplies`, `promos`, `stalls`, `community_posts`, dan `market_locations`. Data dengan status selain Aktif tidak dikirim ke aplikasi. Koleksi pengguna, inventaris, dan profil admin tetap hanya tersedia untuk panel admin.

Flutter melakukan polling setiap tiga detik. Perubahan yang disimpan dari panel admin akan muncul di aplikasi setelah pembacaan berikutnya. Jalankan backend dan MySQL selama aplikasi dipakai. Sinkronisasi Firebase lama tetap nonaktif (`FIREBASE_SYNC_ENABLED=false`) dan tidak diperlukan untuk alur ini.

Frontend menggunakan endpoint same-origin `/api` dan meneruskan permintaan ke backend melalui `BACKEND_API_URL` (default `http://127.0.0.1:4000/api`). Cara ini menghindari masalah CORS di browser. `CORS_ORIGIN` tetap menerima satu atau beberapa origin frontend yang dipisah koma untuk klien yang mengakses API langsung.

## Endpoint

| Method | Endpoint | Auth | Hasil |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Tidak | Status API |
| `POST` | `/api/auth/login` | Tidak | `{ email, password }` → `{ token, expiresAt, user }`; menerima akun `.env` atau admin terdaftar |
| `GET` | `/api/auth/admins` | Bearer | Daftar akun admin dan perannya; dapat dilihat semua admin |
| `POST` | `/api/auth/register` | Super admin | `{ name, email, password }` → membuat akun admin biasa |
| `DELETE` | `/api/auth/admins/:id` | Super admin | Menghapus akun admin biasa lainnya |
| `GET` | `/api/auth/me` | Bearer | Data admin aktif |
| `POST` | `/api/auth/logout` | Bearer | Mengakhiri sesi aktif |
| `POST` | `/api/auth/change-password` | Bearer | `{ currentPassword, newPassword }` → memperbarui kata sandi admin aktif (12–128 karakter) |
| `GET` | `/api/data/:collection` | Bearer | `{ data: [...] }` |
| `GET` | `/api/data/:collection/:id` | Bearer | `{ data: record }` |
| `POST` | `/api/data/:collection` | Bearer | Buat record dan kembalikan `{ data: record }` |
| `PUT`, `PATCH` | `/api/data/:collection/:id` | Bearer | Ganti/perbarui record |
| `DELETE` | `/api/data/:collection/:id` | Bearer; admin untuk record sendiri, super admin semua record; super admin untuk koleksi `users` | Hapus record |

Schema menyediakan tabel khusus `flowers`, `birds`, `fish`, `pets`, `supplies`, `inventory`, `users`, `community_posts`, `market_locations`, dan `admin_profiles`, ditambah `admin_users` serta `admin_records` untuk data lama atau koleksi tambahan. Kolom khusus menyimpan nilai yang dapat dicari (nama, kategori, harga, stok, status, lokasi, dan lainnya); kolom JSON menjaga data tambahan tetap utuh. Data koleksi lama di `admin_records` dipindahkan satu kali dengan aman saat startup dan salinan lamanya dipertahankan. Jika tabel `users` lama tidak cocok dengan schema panel, backend mengarsipkannya sebagai `users_legacy_archive`, lalu menyalin profil nama dan email ke `users` tanpa menyalin kolom password.

Setiap record baru menyimpan pemiliknya. Admin biasa hanya dapat melihat dan mengelola record yang dibuat oleh akun tersebut; super admin dapat melihat dan mengelola semua record. Record lama yang belum memiliki pemilik tetap tersimpan dan hanya terlihat oleh super admin. Tabel `admin_profiles` lama dicocokkan ke akun admin berdasarkan email saat startup.

Akun admin tambahan memiliki kata sandi yang di-hash dengan scrypt. Akun bootstrap dari `ADMIN_EMAIL` di `.env` berperan sebagai super admin. Super admin dapat membuat dan menghapus akun admin biasa; admin biasa hanya dapat melihat daftar akun. Akun super admin dan akun yang sedang digunakan tidak dapat dihapus. Perubahan peran yang berlaku pada akun lama otomatis diterapkan saat backend dimulai. Sesi akun yang dihapus langsung dicabut.

Build produksi: `npm run build`, lalu `npm start`.


## Struktur backend

Setiap fitur API memiliki model, controller, dan route sendiri di src/features. Fitur koleksi memakai middleware autentikasi bersama dari src/middleware; pengelolaan akun dan penghapusan profil pengguna juga menerapkan pemeriksaan peran. Logika penyimpanan MySQL dan migrasi berada di src/data-store.ts, sedangkan aturan tabel disimpan di database/schema.sql.

Fitur yang sudah dipisah: autentikasi, bunga, burung, ikan, hewan peliharaan, perlengkapan, inventaris, pengguna, forum komunitas, lokasi pasar, dan profil admin. Koleksi tambahan lama tetap dilayani melalui route kompatibilitas /api/data/:collection.
