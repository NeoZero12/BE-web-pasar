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
| `GET` | `/` | Tidak | Status sederhana API, sesuai contoh dokumentasi |
| `GET` | `/api/health` | Tidak | Status API |
| `POST` | `/api/auth/login` | Tidak | `{ email, password, rememberMe? }` → `{ token, expiresAt, user }` dan cookie sesi `HttpOnly`; Bearer tetap tersedia untuk Postman/Flutter |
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
| `GET` | `/api/todos` | Bearer | Daftar tugas milik admin yang sedang login |
| `POST` | `/api/todos` | Bearer | `{ task, is_completed? }` → membuat tugas |
| `GET` | `/api/todos/:id` | Bearer | Membaca tugas milik admin yang sedang login |
| `PUT` | `/api/todos/:id` | Bearer | Memperbarui `task` dan/atau `is_completed` |
| `DELETE` | `/api/todos/:id` | Bearer | Menghapus tugas milik admin yang sedang login |

Endpoint daftar data mendukung pagination dan pencarian langsung di query MySQL. Contoh: `GET /api/data/flowers?page=1&limit=20&search=mawar&category=Hias&status=Aktif&sort=name&order=asc`; endpoint publik menerima parameter yang sama, misalnya `/api/public/flowers?page=1&limit=20`. `limit` bernilai 1–100 dan default-nya 50 ketika parameter daftar digunakan. Response berisi `{ data, pagination: { page, limit, total, totalPages } }`. Tanpa parameter daftar, response tetap `{ data: [...] }` seperti sebelumnya agar kompatibel dengan aplikasi Flutter dan panel yang sudah terhubung.

Middleware request logger mencatat method, path tanpa query string, status, dan durasi dalam JSON di terminal. Body request, password, token, dan query pencarian tidak dicatat. Percobaan login dibatasi 10 kali per alamat IP dalam 15 menit; penghitung ini berada di memori proses. Jika backend dijalankan pada beberapa instance, gunakan rate limiter bersama di infrastruktur deploy. Security headers dasar dipasang pada semua response. `TRUST_PROXY_HOPS` default `0`; atur ke jumlah proxy tepercaya yang tetap hanya bila backend berada di belakang reverse proxy.

Schema menyediakan tabel khusus `flowers`, `birds`, `fish`, `pets`, `supplies`, `inventory`, `users`, `community_posts`, `market_locations`, `admin_profiles`, dan `todos`, ditambah `admin_users` serta `admin_records` untuk data lama atau koleksi tambahan. Kolom khusus menyimpan nilai yang dapat dicari (nama, kategori, harga, stok, status, lokasi, dan lainnya); kolom JSON menjaga data tambahan tetap utuh. Data koleksi lama di `admin_records` dipindahkan satu kali dengan aman saat startup dan salinan lamanya dipertahankan. Jika tabel `users` lama tidak cocok dengan schema panel, backend mengarsipkannya sebagai `users_legacy_archive`, lalu menyalin profil nama dan email ke `users` tanpa menyalin kolom password.

Setiap record baru menyimpan pemiliknya. Admin biasa hanya dapat melihat dan mengelola record yang dibuat oleh akun tersebut; super admin dapat melihat dan mengelola semua record. Record lama yang belum memiliki pemilik tetap tersimpan dan hanya terlihat oleh super admin. Tabel `admin_profiles` lama dicocokkan ke akun admin berdasarkan email saat startup.

Akun admin tambahan memiliki kata sandi yang di-hash dengan scrypt. Akun bootstrap dari `ADMIN_EMAIL` di `.env` berperan sebagai super admin. Super admin dapat membuat dan menghapus akun admin biasa; admin biasa hanya dapat melihat daftar akun. Akun super admin dan akun yang sedang digunakan tidak dapat dihapus. Perubahan peran yang berlaku pada akun lama otomatis diterapkan saat backend dimulai. Sesi akun yang dihapus langsung dicabut.

Build produksi: `npm run build`, lalu `npm start`.

## Pengujian Postman dan kisi-kisi UAS

Impor `postman/Splendid_Admin_API.postman_collection.json` dan `postman/Splendid_Admin_Local.postman_environment.json` untuk alur admin dan Flutter. Untuk tugas Todo pada dokumen praktikum, impor juga `postman/Splendid_Todo_Praktikum.postman_collection.json`. Isi `adminEmail` dan `adminPassword` di environment Postman dari `.env`, pilih environment tersebut, lalu jalankan collection Todo dari atas ke bawah. Collection login dan menyimpan token, membuat Todo lalu menyimpan ID dari response, membaca, mengubah, dan menghapus Todo yang sama, serta memeriksa respons 401 dan 404. Dengan demikian test tidak mengandalkan row ber-ID 13/14 yang belum tentu ada di database. Port proyek tetap `4000`; ganti port di environment hanya jika `PORT` backend Anda memang diubah.

Untuk collection ikan, jalankan dari atas ke bawah supaya request `POST /api/data/fish` menyimpan UUID hasil pembuatan ke `recordId`, lalu request `GET`, `PATCH`, `PUT`, dan `DELETE` memakai ID yang sama. Tabel ikan memakai UUID; angka `13` pada URL hanya berhasil bila memang terlihat di daftar ikan akun yang sedang login. Body ikan memakai field seperti `name`, `species`, `category`, `price`, `stock`, dan `status`; `task` serta `is_completed` adalah field Todo dan gunakan route `/api/todos/:id`.

Panduan wawancara UAS adalah contoh pertanyaan dan poin jawaban, bukan spesifikasi yang mewajibkan setiap contoh teknologi dipasang. Implementasi yang dapat ditunjukkan langsung:

| Topik | Implementasi pada proyek |
| --- | --- |
| A3 alur data | Fetch di `FE/src/lib/admin-data.ts` melewati proxy Next.js `/api`, lalu route/controller/model mengakses MySQL dan mengembalikan JSON. Flutter membaca katalog dari `/api/public/*`. |
| A4 auth dan role | Password di-hash dengan scrypt, sesi bertanda tangan memiliki expiry dan dicek role-nya di BE. Browser admin memakai cookie `HttpOnly`; BE tetap menerima Bearer untuk Postman dan Flutter. |
| A5/A9 CRUD dan validasi | Form admin mengirim JSON; BE memvalidasi field dan angka di `validateRecordInput`, lalu query MySQL memakai parameter. Validasi saat ini ditulis manual, belum memakai Zod. |
| A6 upload | FE mengirim Data URL JSON; BE membatasi ukuran 5 MB, memeriksa signature gambar, lalu menyimpan ke `uploads` lokal atau Firebase Storage bila dikonfigurasi. Alur ini bukan multipart/form-data. |
| A7/A8/A10/A11 middleware, route, error, log | Route dipisah per resource, middleware autentikasi/rate-limit/log/security dipakai, 404 dan error handler dipasang paling akhir. Log tidak menyertakan body, password, token, atau query string. |
| A14 pagination dan pencarian | `page`, `limit`, `search`, filter, sort, dan order divalidasi lalu dipakai pada query database dengan parameter binding; response berisi metadata pagination. |
| A15 keamanan | Hash password, token expiry/revocation, role checks, query berparameter, allowlist CORS, rate limit login, security headers, serta secret dari `.env`. |

Proyek ini tidak memiliki fitur AI, jadi A1/A2 tidak dapat didemonstrasikan sebagai integrasi AI. Platform deployment dan hasil pengukuran Lighthouse untuk A12/A13 juga harus diisi berdasarkan deployment/pengukuran tim yang benar-benar dilakukan; README tidak mengklaim angka atau layanan yang belum dikonfigurasi.


## Struktur backend

Setiap fitur API memiliki model, controller, dan route sendiri di src/features. Fitur koleksi memakai middleware autentikasi bersama dari src/middleware; pengelolaan akun dan penghapusan profil pengguna juga menerapkan pemeriksaan peran. Logika penyimpanan MySQL dan migrasi berada di src/data-store.ts, sedangkan aturan tabel disimpan di database/schema.sql.

Fitur yang sudah dipisah: autentikasi, bunga, burung, ikan, hewan peliharaan, perlengkapan, inventaris, pengguna, forum komunitas, lokasi pasar, dan profil admin. Koleksi tambahan lama tetap dilayani melalui route kompatibilitas /api/data/:collection.
