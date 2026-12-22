# Panduan Publikasi KosSync ke Railway

Panduan ini untuk versi KosSync yang menjalankan front-end Svelte dan API Bun dalam **satu layanan** sehingga dosen/teman cukup membuka satu URL.

## Penting sebelum dipublikasikan

- Aplikasi ini masih prototype demonstrasi. Tombol Admin/Penghuni bukan login sungguhan dan belum ada hak akses.
- Semua orang yang mengetahui URL dapat melihat dan mengubah data yang sama, termasuk menghapus data.
- Jangan masukkan nama, nomor telepon, data pembayaran, atau informasi asli. Gunakan data dummy saja.
- Pembayaran hanya simulasi perubahan status, bukan transaksi/payment gateway.
- SQLite harus disimpan pada Railway Volume agar data tidak hilang saat container diganti.

## 1. Perbarui repository GitHub

1. Buat salinan/backup folder proyek lokal terlebih dahulu.
2. Salin file dari paket deployment ini ke folder proyek `KosSync` yang sudah terhubung ke GitHub, dan izinkan Windows mengganti file bila diminta.
3. File yang ditambahkan: `Dockerfile`, `.dockerignore`, `PANDUAN_DEPLOY_RAILWAY.md`.
4. File yang diperbarui: `backend/src/index.js`, `backend/src/db.js`, `frontend/src/lib/api.js`.
5. Buka terminal pada folder utama `KosSync`, lalu jalankan:

```powershell
git status
git add .
git commit -m "Prepare KosSync for public deployment"
git push
```

Pastikan perubahan terbaru tampil pada GitHub.

## 2. Buat project Railway

1. Buka https://railway.com/ dan daftar/login dengan GitHub.
2. Buat project baru: **New Project** → **Deploy from GitHub repo**.
3. Hubungkan akun GitHub jika diminta, lalu pilih repository `KosSync-UAS`.
4. Pastikan source/root directory adalah root repository (kosong/default), bukan `/backend` atau `/frontend`, karena Dockerfile berada di root.
5. Railway akan mendeteksi Dockerfile. Tunggu build dan deployment selesai. Periksa Build/Deploy Logs bila gagal.

## 3. Tambahkan penyimpanan permanen untuk SQLite

1. Pada project Railway, tambahkan Volume dan hubungkan ke service KosSync.
2. Atur mount path menjadi tepat: `/data`.
3. Pada Variables service, pastikan ada `DATA_DIR=/data`.
4. Deploy/redeploy jika Railway meminta.

Tanpa volume, file SQLite berada pada filesystem container yang tidak boleh dianggap permanen.

## 4. Buat URL publik

1. Buka service KosSync → Settings → Networking.
2. Pilih **Generate Domain**.
3. Salin domain `https://....up.railway.app` yang diberikan Railway.
4. Buka domain tersebut. Halaman KosSync seharusnya tampil.
5. Uji API melalui `https://DOMAIN-ANDA/api/health`. Respons harus menunjukkan `status: ok` dan `database: SQLite aktif`.
6. Uji tambah/edit data dummy, refresh browser, dan pastikan data tetap tersimpan.

## 5. Bagikan melalui WhatsApp

Bagikan domain aplikasi, bukan URL GitHub dan bukan `localhost`.

Contoh pesan:

"Assalamu'alaikum, teman-teman. Ini link demo aplikasi KosSync untuk tugas UAS Pemrograman Web Lanjut: https://DOMAIN-ANDA.up.railway.app. Silakan dicoba melalui HP atau laptop. Catatan: ini masih prototype demonstrasi; mohon gunakan data dummy saja dan jangan memasukkan data pribadi. Data uji terlihat oleh pengguna lain dan dapat berubah." 

## 6. Biaya dan kondisi layanan

Periksa halaman harga Railway sebelum deploy. Paket Free saat ini memberikan kredit penggunaan bulanan dan layanan dapat tidur ketika tidak aktif; saat diakses kembali, aplikasi mungkin perlu waktu untuk bangun. Volume juga memiliki batas penyimpanan. Penggunaan yang melampaui kredit gratis dapat membuat layanan berhenti sampai siklus berikutnya atau paket diubah. Jangan berasumsi hosting selalu gratis/selalu aktif.

- Harga dan paket: https://docs.railway.com/pricing/plans
- Free plan: https://docs.railway.com/pricing/free-plan
- Volume: https://docs.railway.com/volumes

## 7. Cara update setelah mengubah kode

Dari folder utama proyek:

```powershell
git add .
git commit -m "Update KosSync"
git push
```

Railway akan melakukan deployment ulang ketika menerima push ke branch yang terhubung (umumnya `main`). Setelah deployment selesai, uji kembali domain publik.

## 8. Kembali ke mode lokal

Pengembangan lokal tetap sama:

Terminal 1:

```powershell
cd backend
bun run dev
```

Terminal 2:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Buka `http://localhost:5173`. Kode API otomatis memakai `http://localhost:3001` pada mode development.
