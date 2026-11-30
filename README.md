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

## Akun Demo Bawaan

- **Admin**: `admin@kampus.ac.id` / `admin123`
- **Mahasiswa 1**: `budi@mahasiswa.ac.id` / `mhs123`
- **Mahasiswa 2**: `siti@mahasiswa.ac.id` / `mhs123`

## Cara Menjalankan di Lokal

### 1. Jalankan Back-end (Port `3001`)
```bash
cd backend
npm install
npm start
```
Back-end berjalan di `http://localhost:3001`.

### 2. Jalankan Front-end (Port `5173`)
Buka terminal baru:
```bash
cd frontend
npm install
npm run dev
```
Front-end berjalan di `http://localhost:5173` dan berkomunikasi ke back-end melalui `http://localhost:3001` (dapat dikonfigurasi lewat `VITE_API_URL` pada file `.env`).

### 3. Menjalankan Pengujian Otomatis Back-end
```bash
cd backend
npm test
```
