# Splendid Admin

Panel administrasi Pasar Splendid Malang. Frontend Next.js berada di `FE/src`, API Express berada di `BE/src`, dan MySQL/MariaDB menjadi database bersama panel admin serta aplikasi Flutter.

## Menjalankan di Windows dengan Laragon

1. Jalankan MySQL dari Laragon.
2. Buka terminal pertama di folder proyek:

   ```powershell
   Set-Location .\BE
   if (-not (Test-Path .env)) { Copy-Item .env.example .env }
   ```

   Jika `.env` baru dibuat, atur `ADMIN_EMAIL`, `ADMIN_PASSWORD` (minimal 12 karakter), `AUTH_TOKEN_SECRET` (minimal 32 karakter), dan kredensial MySQL. Pengguna MySQL perlu izin membuat database `pasar_splendid` jika database belum ada.

   ```powershell
   npm install
   npm run dev
   ```

   Backend membuat tabel dari `database/schema.sql` saat mulai dan melayani API pada `http://127.0.0.1:4000/api`.

3. Buka terminal kedua dari folder proyek:

   ```powershell
   Set-Location .\FE
   if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
   npm install
   npm run dev
   ```

4. Buka `http://localhost:3000`, lalu masuk memakai email dan kata sandi admin yang diatur pada backend `.env`.

Frontend memakai proxy Next.js `/api` ke backend, jadi browser tidak mengakses database secara langsung. Sesi web memakai cookie `HttpOnly`; API juga mengembalikan Bearer token agar Postman dan klien Flutter yang sudah memakai token tetap kompatibel. Flutter membaca data publik dari backend yang sama; data katalog yang disimpan dari panel akan tampil di aplikasi dalam beberapa detik. Koleksi akun dan inventaris tetap privat untuk admin. URL backend frontend admin dapat diubah melalui `BACKEND_API_URL` pada `FE/.env.local`.

Untuk Flutter yang berjalan di emulator atau perangkat fisik, gunakan alamat host yang dapat dijangkau perangkat (contoh emulator Android `http://10.0.2.2:4000/api` atau IP LAN komputer), bukan `localhost` perangkat. Endpoint katalog publik tidak memerlukan Bearer token.

## Build produksi

Jalankan `npm run build` pada masing-masing folder. Jalankan backend dengan `npm start` dan frontend dengan `npm start`; pastikan database dan layanan backend aktif sebelum membuka frontend.
