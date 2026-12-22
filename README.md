# KosSync — Sistem Informasi Manajemen Kos-kosan

KosSync adalah prototype aplikasi web untuk membantu pemilik kos mengelola kamar, penghuni, tagihan, dan komplain fasilitas. Proyek ini disusun mengikuti proposal UAS Pemrograman Web Lanjut.

## 1. Kesesuaian dengan proposal

| Komponen proposal | Implementasi pada proyek |
|---|---|
| Svelte (front-end) | Svelte 5 + Vite untuk dashboard admin dan portal penghuni responsif |
| Bun (back-end) | Bun.serve sebagai server REST API |
| Database | SQLite lokal melalui driver bawaan `bun:sqlite` |
| CRUD kamar | Tambah, lihat, edit, hapus kamar |
| CRUD penghuni | Tambah, lihat, edit, hapus penghuni; status kamar ikut diperbarui |
| CRUD tagihan | Buat, lihat, edit, hapus dan ubah status tagihan |
| CRUD komplain | Kirim, lihat, edit status/detail, hapus komplain |
| Tampilan admin | Sidebar, dashboard, tabel data, dan rekap |
| Tampilan penghuni | Informasi kamar, tagihan, konfirmasi demo, serta formulir komplain |

**Catatan ruang lingkup:** proposal tidak menentukan produk database secara spesifik. Untuk demonstrasi lokal ini dipilih SQLite supaya mudah dijalankan tanpa akun layanan cloud. Pemilihan ini merupakan keputusan implementasi, bukan kutipan bahwa proposal mewajibkan SQLite.

## 2. Kebutuhan perangkat

- Windows 10/11, macOS, atau Linux.
- Node.js **20.19+ atau 22.12+** untuk Vite. Disarankan memakai Node.js 22 LTS yang memenuhi syarat tersebut.
- Bun versi stabil terbaru untuk menjalankan API dan database `bun:sqlite`.
- Visual Studio Code atau editor kode lain.
- Browser modern seperti Chrome atau Edge.
- Koneksi internet saat pertama kali memasang dependensi front-end.

Periksa instalasi:

```bash
node -v
npm -v
bun --version
```

## 3. Cara instalasi dan menjalankan aplikasi

### Langkah A — Ekstrak dan buka folder

1. Ekstrak file ZIP proyek.
2. Buka folder `KosSync` menggunakan Visual Studio Code.
3. Pastikan di dalamnya terdapat folder `backend` dan `frontend`.

### Langkah B — Pasang Bun (sekali saja)

Pada Windows, buka PowerShell lalu jalankan perintah resmi berikut:

```powershell
powershell -c "irm bun.sh/install.ps1|iex"
```

Tutup dan buka kembali terminal, kemudian jalankan:

```powershell
bun --version
```

Pada macOS/Linux, ikuti petunjuk instalasi resmi Bun di https://bun.com/docs/installation.

### Langkah C — Jalankan server back-end

Buka **Terminal 1** di VS Code, lalu jalankan:

```powershell
cd backend
bun run dev
```

Jika berhasil, terminal akan menampilkan alamat API:

```text
KosSync API berjalan di http://localhost:3001
```

Jangan tutup terminal ini selama aplikasi digunakan.

### Langkah D — Pastikan API aktif

Buka browser dan akses:

```text
http://localhost:3001/api/health
```

Respons yang diharapkan kurang lebih:

```json
{
  "status": "ok",
  "application": "KosSync API",
  "database": "SQLite aktif"
}
```

Jika alamat tersebut menampilkan JSON dengan `status: ok`, back-end dan koneksi database lokal sudah aktif.

### Langkah E — Jalankan front-end

Buka **Terminal 2** (terminal baru, jangan menghentikan Terminal 1), lalu jalankan:

```powershell
cd frontend
npm install
npm run dev
```

Buka alamat yang ditampilkan Vite, secara default:

```text
http://localhost:5173
```

Gunakan alamat tersebut, bukan membuka `index.html` secara langsung melalui `file://`.

### Langkah F — Uji fungsi utama

1. Buka Dashboard dan perhatikan ringkasan kamar serta tagihan.
2. Buka **Data Kamar**, tambah kamar baru, lalu pastikan kamar muncul pada tabel.
3. Buka **Data Penghuni**, tambahkan penghuni dan pilih kamar yang berstatus Kosong.
4. Buka **Tagihan**, buat tagihan untuk penghuni tersebut.
5. Buka **Komplain**, buat laporan kendala fasilitas.
6. Edit status komplain dari `Baru` ke `Diproses`, lalu ke `Selesai`.
7. Klik **Lihat sebagai Penghuni** untuk melihat portal penghuni. Pada mode demo, pilih penghuni melalui dropdown apabila tersedia lebih dari satu data.
8. Kembali ke Admin melalui tombol di bagian atas.

Untuk menghentikan server, tekan `Ctrl + C` pada masing-masing terminal.

## 4. Struktur folder

```text
KosSync/
├── README.md
├── PANDUAN_PRESENTASI.md
├── .gitignore
├── backend/
│   ├── package.json
│   ├── data/                 # Database SQLite dibuat otomatis di sini
│   └── src/
│       ├── db.js             # Koneksi, tabel, relasi, dan data contoh
│       └── index.js          # Server Bun dan REST API CRUD
└── frontend/
    ├── package.json
    ├── index.html
    ├── vite.config.js
    └── src/
        ├── main.js           # Titik masuk aplikasi Svelte
        ├── App.svelte        # Tampilan, state, formulir, dan interaksi
        ├── app.css           # Desain visual dan responsif
        └── lib/
            └── api.js        # Penghubung front-end dengan API
```

## 5. Endpoint API

Semua endpoint menggunakan basis alamat `http://localhost:3001`.

| Metode | Endpoint | Kegunaan |
|---|---|---|
| GET | `/api/health` | Memeriksa status server dan database |
| GET, POST | `/api/rooms` | Melihat dan menambah kamar |
| PUT, DELETE | `/api/rooms/:id` | Mengubah dan menghapus kamar |
| GET, POST | `/api/tenants` | Melihat dan menambah penghuni |
| PUT, DELETE | `/api/tenants/:id` | Mengubah dan menghapus penghuni |
| GET, POST | `/api/bills` | Melihat dan membuat tagihan |
| PUT, DELETE | `/api/bills/:id` | Mengubah status/data dan menghapus tagihan |
| GET, POST | `/api/complaints` | Melihat dan membuat komplain |
| PUT, DELETE | `/api/complaints/:id` | Mengubah dan menghapus komplain |

## 6. Data awal dan penyimpanan

Saat pertama dijalankan, aplikasi otomatis membuat file `backend/data/kossync.sqlite` beserta tabel dan data contoh: 8 kamar, 4 penghuni, 4 tagihan, dan 3 komplain. Data tersebut hanya data demonstrasi; silakan ubah atau tambahkan data uji Anda.

Data tersimpan di file SQLite lokal, sehingga tidak hilang hanya karena browser ditutup atau server dihentikan. Jangan menghapus file database ketika server sedang berjalan.

Untuk mengulang dari data contoh awal:
1. Hentikan server back-end dengan `Ctrl + C`.
2. Hapus file `backend/data/kossync.sqlite`.
3. Jalankan kembali `bun run dev` dari folder `backend`.

File database dikecualikan oleh `.gitignore`, sehingga data lokal tidak ikut terkirim ke GitHub.

## 7. Batasan prototype yang harus dijelaskan saat presentasi

- Pergantian Admin/Penghuni saat ini adalah **mode demonstrasi antarmuka**, bukan sistem login dan otorisasi yang aman.
- Tombol konfirmasi/lunasi mengubah status tagihan secara simulasi. Belum ada payment gateway, transfer bank otomatis, verifikasi bukti transfer, atau notifikasi pembayaran.
- Database SQLite berjalan lokal pada komputer. Belum ada sinkronisasi cloud atau akses multi-perangkat melalui satu server produksi.
- Laporan merupakan rekap sederhana dari data tagihan yang tersimpan; belum ada ekspor PDF/Excel.
- Data awal bersifat contoh untuk menguji aplikasi, bukan data penghuni sebenarnya.

Batasan ini bukan berarti rancangan gagal. Jelaskan sebagai ruang pengembangan berikutnya: autentikasi dan hak akses, deployment server/cloud, integrasi pembayaran, unggah bukti bayar, notifikasi, serta ekspor laporan.

## 8. Troubleshooting

| Kendala | Penyebab umum | Solusi |
|---|---|---|
| `bun` tidak dikenali | Bun belum terpasang atau terminal belum diperbarui | Instal Bun, tutup-buka terminal, cek `bun --version` |
| `Cannot find package` saat menjalankan Vite | Dependensi front-end belum dipasang | Masuk folder `frontend`, jalankan `npm install` |
| `Cannot connect to API` | Back-end belum aktif | Jalankan `bun run dev` pada Terminal 1 dan cek `/api/health` |
| Port 3001 sudah dipakai | Ada proses lain memakai port API | Tutup proses lama atau ubah variabel `PORT` sebelum menjalankan Bun |
| Port 5173 sudah dipakai | Ada proses Vite lain | Hentikan server lama; konfigurasi saat ini sengaja memakai port tetap agar URL mudah dikenali |
| `bun:sqlite` tidak ditemukan | API dijalankan menggunakan Node.js, bukan Bun | Jalankan back-end dengan `bun run dev` |
| Kamar tidak bisa dipilih saat tambah penghuni | Status kamar bukan `Kosong` | Pilih kamar kosong atau ubah statusnya setelah memastikan tidak ada penghuni |
| Nomor kamar duplikat | Nomor kamar harus unik | Gunakan nomor kamar yang belum terdaftar |
| Data lama masih muncul | Data tersimpan di SQLite | Hapus database setelah menghentikan back-end bila ingin mengulang data contoh |

## 9. Cara mengunggah ke GitHub dan mengumpulkan UAS

Dari folder utama `KosSync`, jalankan:

```bash
git init
git add .
git commit -m "Final project KosSync"
git branch -M main
```

Buat repository baru di GitHub, lalu hubungkan repository lokal dengan alamat repository milik Anda:

```bash
git remote add origin https://github.com/USERNAME/NAMA-REPOSITORY.git
git push -u origin main
```

Ganti `USERNAME` dan `NAMA-REPOSITORY` dengan informasi repository Anda sendiri. Pastikan repository dapat dibuka oleh dosen (public, atau dosen diberi akses bila private). Setelah itu, salin URL repository GitHub dan tempelkan ke kolom submission LMS yang meminta Link GitHub.

Contoh bentuk URL yang dikumpulkan:

```text
https://github.com/username/kossync
```

Jangan mengumpulkan URL lokal `http://localhost:5173` sebagai link GitHub. URL localhost hanya dapat diakses dari komputer yang menjalankan aplikasi.
