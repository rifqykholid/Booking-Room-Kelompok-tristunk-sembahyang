# Aplikasi Booking Ruang Belajar Online

Aplikasi web full-stack untuk pemesanan ruang belajar kampus yang memisahkan **Front-end** (`React + Vite`) dan **Back-end** (`Node.js + Express + SQLite`) dengan komunikasi menggunakan **protokol HTTP (REST API)**.

## Fitur & Use Case

| Kode | Use Case | Aktor | Deskripsi |
| :--- | :--- | :--- | :--- |
| UC-01 | Login | Mahasiswa, Admin | Masuk ke sistem dan menentukan peran (`student` / `admin`) |
| UC-02 | Lihat ruangan | Mahasiswa | Melihat daftar ruangan, kapasitas, fasilitas, dan slot kosong per tanggal |
| UC-03 | Buat pemesanan | Mahasiswa | Memesan ruangan pada tanggal dan jam tertentu dengan validasi bentrok |
| UC-04 | Lihat riwayat pemesanan | Mahasiswa, Admin | Mahasiswa melihat pemesanan sendiri; Admin melihat semua pemesanan |
| UC-05 | Ubah jadwal pemesanan | Mahasiswa | Mengubah tanggal/jam pemesanan dengan pengecekan bentrok ulang |
| UC-06 | Batalkan pemesanan | Mahasiswa | Menghapus pemesanan sehingga slot ruangan tersedia kembali |
| UC-07 | Kelola ruangan (CRUD) | Admin | Menambah, melihat, mengubah, dan menghapus data ruangan |
| UC-08 | Kelola pengguna (CRUD) | Admin | Menambah, melihat, mengubah, dan menghapus data pengguna |
| UC-09 | Setujui/tolak pemesanan | Admin | Mengubah status pemesanan menjadi `approved` atau `rejected` |

## Struktur Entitas & Endpoint REST API (HTTP)

### Entitas
- **User**: `id`, `name`, `email`, `role` (`student` / `admin`)
- **Room**: `id`, `name`, `capacity`, `facilities`
- **Booking**: `id`, `user_id`, `room_id`, `date`, `start_time`, `end_time`, `status` (`pending` / `approved` / `rejected`)

### Endpoint Utama
- **Auth**: `POST /auth/login`, `POST /auth/register`, `GET /auth/me`
- **User**: `POST /users`, `GET /users`, `GET /users/:id`, `PUT /users/:id`, `DELETE /users/:id`
- **Room**: `POST /rooms`, `GET /rooms`, `GET /rooms?date=YYYY-MM-DD`, `GET /rooms/:id`, `PUT /rooms/:id`, `DELETE /rooms/:id`
- **Booking**: `POST /bookings`, `GET /bookings`, `GET /bookings/:id`, `PUT /bookings/:id`, `DELETE /bookings/:id`

## Penerapan Twelve-Factor App

| Prinsip | Penerapan |
| :--- | :--- |
| Codebase | Front-end dan back-end dilacak dalam satu repositori Git. Kode yang sama dipakai di semua environment, yang berbeda hanya konfigurasinya. |
| Dependencies | Semua dependency dideklarasikan di `package.json` dengan versi pasti, dikunci oleh `package-lock.json`, diisolasi di `node_modules`, dan dipasang dengan `npm ci`. Versi Node.js dinyatakan di `engines` dan `.nvmrc`. |
| Config | Konfigurasi dan rahasia dibaca dari environment variable. File `.env` tidak di-commit; contohnya ada di `.env.example`. |

## Cara Menjalankan di Lokal

Butuh Node.js 22.13 atau lebih baru.

### 1. Pasang dependency
```bash
npm run setup
```

### 2. Siapkan konfigurasi
Salin file contoh (di Windows CMD gunakan `copy` sebagai pengganti `cp`):
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
Lalu isi `AUTH_SECRET` di `backend/.env`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Jalankan (dua terminal)
```bash
npm run dev:backend    # http://localhost:3001
npm run dev:frontend   # http://localhost:5173
```

### 4. Pengujian
```bash
npm run test:backend
```

## Konfigurasi

| Variabel | Bagian | Keterangan |
| :--- | :--- | :--- |
| `PORT` | back-end | Port API |
| `DB_PATH` | back-end | Lokasi file SQLite |
| `AUTH_SECRET` | back-end | Kunci penanda tangan token (rahasia) |
| `TOKEN_TTL_HOURS` | back-end | Masa berlaku token |
| `CORS_ORIGIN` | back-end | Alamat front-end yang diizinkan |
| `DEFAULT_USER_PASSWORD` | back-end | Sandi awal pengguna buatan admin |
| `SEED_DEMO_DATA`, `SEED_*_PASSWORD` | back-end | Data dan akun demo |
| `VITE_API_URL` | front-end | Alamat API (dibaca saat build) |
| `FRONTEND_PORT`, `FRONTEND_PREVIEW_PORT` | front-end | Port server Vite |
| `VITE_DEMO_*_PASSWORD` | front-end | Tombol login cepat. Nilai `VITE_*` terlihat di browser, jadi jangan isi rahasia. |

## Akun Demo

Dibuat saat database masih kosong dan `SEED_DEMO_DATA=true`. Sandi mengikuti nilai di `backend/.env`.

- **Admin**: `admin@kampus.ac.id`
- **Mahasiswa**: `budi@mahasiswa.ac.id`, `siti@mahasiswa.ac.id`
