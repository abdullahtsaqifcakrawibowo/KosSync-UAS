# Panduan Presentasi UAS — KosSync

Dokumen ini membantu menjelaskan tujuan, alur kerja, struktur kode, pengujian, dan batasan prototype KosSync. Gunakan bahasa sendiri; tidak perlu menghafal semua kode.

## 1. Naskah pembukaan (sekitar 1 menit)

Assalamu’alaikum warahmatullahi wabarakatuh.

Pada kesempatan ini saya akan mempresentasikan proyek akhir Pemrograman Web Lanjut yang berjudul **KosSync: Sistem Informasi Manajemen Kos-kosan Terpadu**. Aplikasi ini dirancang untuk membantu pemilik kos dalam mengelola data kamar, penghuni, tagihan pembayaran, dan komplain fasilitas secara terpusat.

Latar belakangnya adalah pengelolaan kos yang masih dilakukan secara manual dapat menimbulkan kesulitan dalam mencari data penghuni, memantau kamar kosong, mengetahui tunggakan, dan mencatat keluhan penghuni. Karena itu, KosSync menyediakan dashboard admin dan portal penghuni yang dapat diakses melalui browser serta menyesuaikan ukuran layar.

Teknologi yang digunakan adalah Svelte untuk front-end, Bun untuk back-end API, dan SQLite sebagai database lokal pada prototype ini.

## 2. Cara menjelaskan alur sistem

Jelaskan alur sederhananya sebagai berikut:

1. Pengguna membuka aplikasi melalui browser.
2. Halaman Svelte menampilkan dashboard atau portal penghuni.
3. Ketika pengguna melihat atau mengubah data, front-end memanggil fungsi pada `frontend/src/lib/api.js`.
4. Fungsi tersebut mengirim HTTP request ke server Bun di `backend/src/index.js`.
5. Server memvalidasi data, menjalankan query ke SQLite melalui `backend/src/db.js`, lalu mengirim respons JSON.
6. Svelte menerima respons dan memperbarui tampilan.

Gambaran alur:

```text
Admin / Penghuni
       |
       v
Browser — Svelte (App.svelte)
       |
       v
api.js — HTTP request / JSON
       |
       v
Bun REST API (index.js)
       |
       v
SQLite (db.js)
       |
       v
Respons JSON kembali ke Svelte
```

Kalimat penting: **front-end bertugas menampilkan dan mengirim permintaan, back-end mengatur proses dan validasi, sedangkan database menyimpan data.**

## 3. Penjelasan setiap bagian kode

### A. `frontend/src/main.js` — titik masuk aplikasi

File ini mengimpor fungsi `mount` dari Svelte, mengimpor komponen utama `App.svelte`, lalu mengimpor CSS. Perintah `mount(App, { target: document.getElementById('app') })` memasang komponen App ke elemen HTML dengan ID `app`.

Cara menjelaskannya:

> File main.js adalah pintu masuk front-end. Di sini aplikasi Svelte dipasang ke halaman HTML, kemudian style global dimuat.

### B. `frontend/src/App.svelte` — antarmuka dan interaksi

Ini adalah komponen utama aplikasi. Bagian `<script>` mengatur data, fungsi, dan interaksi. Bagian markup setelahnya menentukan apa yang tampil pada layar.

Variabel penting:

- `mode`: menentukan tampilan Admin atau Penghuni.
- `activeView`: menentukan menu yang sedang dibuka, seperti dashboard, kamar, penghuni, tagihan, komplain, atau laporan.
- `rooms`, `tenants`, `bills`, `complaints`: menyimpan data yang diterima dari API untuk ditampilkan.
- `isLoading`: menandai proses pengambilan data.
- `pageError` dan `notice`: menampilkan pesan kesalahan dan keberhasilan.
- `form` dan `activeModal`: menyimpan isi serta jenis formulir tambah/edit data.

Fungsi penting:

- `onMount(loadAll)`: memanggil `loadAll()` saat komponen pertama kali ditampilkan.
- `loadAll()`: meminta empat kumpulan data sekaligus melalui `Promise.all`, kemudian memperbarui tampilan.
- `openForm()`: menyiapkan nilai awal formulir untuk tambah atau edit.
- `saveRecord()`: mengambil data formulir dan mengirimkannya ke API dengan metode POST atau PUT.
- `deleteRecord()`: meminta konfirmasi, lalu mengirim DELETE ke API.
- `markBillPaid()`: mengubah status tagihan menjadi Lunas untuk simulasi.
- `sendResidentComplaint()`: mengirim komplain dari portal penghuni.
- `money()`: mengubah angka menjadi format mata uang Rupiah.

Penjelasan reaktivitas:

> Svelte memperbarui tampilan ketika data komponen berubah. Contohnya, setelah penghuni baru berhasil disimpan, `loadAll()` mengambil ulang data sehingga daftar penghuni, status kamar, dan ringkasan dashboard ikut diperbarui.

Bagian markup menggunakan kondisi `{#if}` untuk menampilkan halaman sesuai menu dan mode pengguna, serta `{#each}` untuk mengulang baris tabel berdasarkan data dari database.

### C. `frontend/src/lib/api.js` — penghubung ke back-end

- `API_URL` menentukan alamat server Bun, yaitu `http://localhost:3001` secara default.
- `request()` menjalankan `fetch()`, mengubah respons menjadi JSON, dan memeriksa apakah respons berhasil.
- Jika server tidak dapat dihubungi, fungsi mengembalikan pesan yang mudah dipahami.
- `createResource()` membuat fungsi `list`, `create`, `update`, dan `remove` untuk setiap resource.

Cara menjelaskannya:

> File api.js memusatkan komunikasi ke server. Jadi komponen tidak menulis fetch berulang-ulang; cukup memanggil api.rooms.list(), api.tenants.create(), atau fungsi sejenis.

### D. `backend/src/index.js` — server dan REST API

`Bun.serve()` menjalankan HTTP server. Server membaca URL dan metode HTTP dari setiap request, lalu menentukan fungsi yang harus dijalankan.

Bagian-bagian penting:

- `PORT`: menentukan port server, secara default 3001.
- `corsHeaders`: mengatur izin request dari front-end lokal.
- `json()`: mengirim respons JSON dengan kode status HTTP.
- `bodyOf()`: membaca isi request JSON.
- `requiredText()` dan `requiredNumber()`: memeriksa data teks dan angka agar tidak kosong atau tidak valid.
- `allowed()`: memastikan nilai status termasuk pilihan yang diperbolehkan.
- `listRooms()`, `listTenants()`, `listBills()`, `listComplaints()`: membaca data dari tabel dan menggabungkan informasi terkait.
- `handleRooms()`, `handleTenants()`, `handleBills()`, `handleComplaints()`: menangani operasi CRUD tiap jenis data.

Cara menjelaskannya:

> Back-end menjadi pusat pemrosesan. Setiap request diperiksa berdasarkan endpoint dan metode HTTP. Data divalidasi terlebih dahulu sebelum disimpan atau diubah, lalu server mengirim respons JSON kepada front-end.

Contoh metode HTTP:

| Metode | Arti | Contoh di KosSync |
|---|---|---|
| GET | Membaca data | Menampilkan daftar kamar |
| POST | Menambah data | Mendaftarkan penghuni |
| PUT | Memperbarui data | Mengubah status tagihan |
| DELETE | Menghapus data | Menghapus data komplain |

### E. `backend/src/db.js` — database

File ini menggunakan `Database` dari modul bawaan `bun:sqlite`. Database disimpan sebagai file `backend/data/kossync.sqlite`.

Empat tabel utama:

- `rooms`: nomor kamar, tipe, harga, status, fasilitas.
- `tenants`: nama, nomor telepon, kamar, tanggal mulai sewa.
- `bills`: penghuni, periode, nominal, jatuh tempo, status.
- `complaints`: penghuni, kamar, judul, deskripsi, status, waktu laporan.

Relasi data:

- Satu kamar aktif ditempati maksimal satu penghuni pada rancangan prototype ini.
- Satu penghuni dapat memiliki beberapa tagihan.
- Satu penghuni dapat mengirim beberapa komplain.
- `room_id` dan `tenant_id` menghubungkan data antartabel.

`seedDatabase()` memasukkan data contoh ketika database masih kosong. Tujuannya agar aplikasi langsung dapat didemonstrasikan tanpa harus mengisi semua data dari awal.

Cara menjelaskannya:

> Database menyimpan data secara permanen dalam file SQLite. Tabel dibuat jika belum ada, lalu data contoh dimasukkan hanya saat tabel kamar masih kosong. Karena itu, ketika server dimatikan dan dijalankan kembali, data yang sudah tersimpan tetap ada.

### F. `frontend/src/app.css` — tampilan

CSS mengatur warna utama navy dan teal, sidebar, kartu dashboard, tabel, formulir, modal, serta tampilan responsif. Aturan `@media` mengubah layout ketika lebar layar mengecil sehingga navigasi dan kartu tetap mudah digunakan pada ponsel.

Cara menjelaskannya:

> File CSS memisahkan pengaturan visual dari logika aplikasi. Desain dibuat responsif agar halaman admin nyaman pada desktop dan portal penghuni tetap dapat dibaca pada layar mobile.

### G. `frontend/vite.config.js` — konfigurasi pengembangan

File ini mengaktifkan plugin Svelte di Vite dan menetapkan port front-end 5173. `strictPort: true` membuat Vite berhenti dengan pesan error apabila port tersebut sedang dipakai, bukan diam-diam berpindah port.

## 4. Contoh penjelasan CRUD

**Create:** Admin membuka menu Data Kamar, memilih Tambah Data, mengisi formulir, lalu menekan Simpan. Svelte mengirim POST melalui api.js. Bun memvalidasi isi dan memasukkan baris baru ke SQLite.

**Read:** Ketika dashboard dibuka, `loadAll()` meminta data kamar, penghuni, tagihan, dan komplain dengan GET. Data JSON kemudian ditampilkan dalam kartu dan tabel.

**Update:** Admin mengedit status komplain. Front-end mengirim PUT. Back-end memeriksa ID, memvalidasi status, lalu memperbarui baris terkait.

**Delete:** Admin menekan tombol hapus. Aplikasi meminta konfirmasi, mengirim DELETE, kemudian memuat kembali data agar tampilan sesuai database.

## 5. Urutan demonstrasi langsung di depan dosen

1. Buka aplikasi di `http://localhost:5173` dan mulai dari Dashboard.
2. Tunjukkan kartu Total Kamar, Kamar Terisi, Kamar Kosong, dan Belum Lunas.
3. Masuk Data Kamar. Tunjukkan daftar kamar dan tambahkan satu kamar uji bernomor `D-01`.
4. Masuk Data Penghuni. Tambahkan penghuni uji dan tempatkan ke kamar `D-01`.
5. Kembali ke Dashboard untuk menunjukkan perubahan status kamar.
6. Masuk Tagihan. Buat tagihan untuk penghuni uji.
7. Masuk Komplain. Tambahkan komplain dan ubah statusnya menjadi `Diproses`, kemudian `Selesai`.
8. Pindah ke tampilan Penghuni. Pilih penghuni uji, tunjukkan informasi kamar, tagihan, dan formulir komplain.
9. Kembali ke Admin dan tunjukkan Laporan.
10. Tutup dengan menjelaskan penyimpanan SQLite dan batasan prototype.

**Tips:** lakukan percobaan alur ini sekali sebelum presentasi. Gunakan data uji, jangan menghapus data contoh utama ketika sedang demo. Pastikan dua terminal (Bun dan Vite) aktif sebelum membuka browser.

## 6. Pertanyaan dosen yang mungkin muncul

**Mengapa memilih Svelte?**

Svelte digunakan karena merupakan framework front-end yang mengkompilasi komponen menjadi JavaScript dan mendukung pembaruan tampilan secara reaktif. Hal ini membantu membuat dashboard interaktif dan responsif.

**Apa fungsi Bun?**

Bun menjalankan server back-end, menerima request HTTP dari front-end, memvalidasi data, mengelola proses CRUD, dan mengirim respons JSON. Dalam proyek ini Bun juga menyediakan driver SQLite bawaan.

**Mengapa memakai SQLite?**

Karena fokus demonstrasi adalah aplikasi yang bisa dijalankan secara lokal tanpa konfigurasi server database terpisah. SQLite menyimpan data dalam satu file sehingga instalasi dan pengujian lebih sederhana. Untuk penggunaan banyak cabang atau akses bersama secara online, aplikasi perlu dipindahkan ke server dan database terpusat.

**Apakah data benar-benar tersimpan?**

Ya. Data CRUD disimpan ke file SQLite lokal. Selama file database tidak dihapus, data akan tetap ada meskipun browser atau server ditutup.

**Apakah pembayaran sudah terintegrasi bank?**

Belum. Fitur pada prototype ini mencatat dan mengubah status pembayaran sebagai simulasi. Integrasi payment gateway, unggah bukti transfer, dan proses verifikasi adalah pengembangan berikutnya.

**Apakah ada login dan pembagian hak akses?**

Pada prototype ini belum ada autentikasi. Tombol Admin/Penghuni hanya untuk memperlihatkan dua rancangan antarmuka. Untuk produksi, perlu login, pengamanan password, sesi, dan otorisasi di back-end.

**Apakah aplikasi bisa digunakan beberapa perangkat sekaligus?**

Versi ini menggunakan SQLite lokal pada komputer yang menjalankan Bun, sehingga belum menyediakan sinkronisasi cloud. Agar dapat dipakai banyak perangkat, back-end harus di-deploy ke server yang dapat diakses dan memakai database terpusat.

**Apa manfaat utama aplikasi?**

Data kamar dan penghuni lebih terstruktur, status tagihan mudah dipantau, dan komplain memiliki status penanganan. Hal ini sejalan dengan tujuan proposal, yaitu digitalisasi, transparansi, dan efisiensi pengelolaan kos.

## 7. Naskah penutup (sekitar 30 detik)

Demikian demonstrasi aplikasi KosSync. Dari prototype ini, dapat disimpulkan bahwa pengelolaan data kamar, penghuni, tagihan, dan komplain dapat disatukan ke dalam satu aplikasi web. Pengembangan selanjutnya dapat mencakup autentikasi, database cloud, integrasi pembayaran, notifikasi, serta ekspor laporan. Terima kasih. Wassalamu’alaikum warahmatullahi wabarakatuh.

## 8. Cara mengurangi gugup saat presentasi

- Jangan menghafal setiap baris program. Pahami fungsi setiap file dan alur data dari browser sampai database.
- Saat membuka file, jelaskan dulu **tujuan file**, lalu tunjukkan satu atau dua fungsi penting.
- Lakukan demo dengan urutan yang sama seperti bagian 5 agar tidak meloncat-loncat.
- Jika ditanya fitur yang belum ada, jawab jujur bahwa fitur tersebut masuk rencana pengembangan, bukan mengaku sudah berjalan.
- Jika aplikasi mengalami kendala, periksa dua hal paling awal: server Bun di port 3001 dan server Vite di port 5173.

Kalimat pengingat: **“Saya memahami alur sistem, fungsi tiap bagian, dan batasan implementasi. Saya tidak harus menghafal semua sintaks untuk menjelaskan proyek saya.”**
