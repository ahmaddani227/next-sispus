# PENGUJIAN BLACK BOX (BLACK BOX TESTING)
## SISTEM INFORMASI PERPUSTAKAAN MADRASAH (SIPUS AR-RASYID)
**Dokumen Pengujian Fungsional Perangkat Lunak untuk Laporan Capstone Project / Tugas Akhir**

---

### 1. INFORMASI PENGUJIAN

| Atribut Pengujian | Keterangan |
| :--- | :--- |
| **Nama Sistem** | SIPUS Ar-Rasyid (Sistem Informasi Perpustakaan Madrasah) |
| **Metode Pengujian** | *Black Box Testing* (*Equivalence Partitioning* & *Boundary Value Analysis*) |
| **Ruang Lingkup** | 1. Modul Autentikasi Pengguna<br>2. Modul Autorisasi & *Role-Based Access Control* (RBAC)<br>3. Modul Sistem Manajemen & Konfigurasi (*System Settings*) |
| **Lingkungan Uji** | • **Framework:** Next.js 16 (App Router), React 19, TypeScript<br>• **Basis Data:** PostgreSQL (Supabase) via Prisma ORM 7<br>• **Browser:** Google Chrome (Chromium Engine)<br>• **Resolusi Layar:** Desktop (1920x1080) & Laptop (1366x768) |
| **Tanggal Pengujian** | November 2026 |
| **Penguji (Tester)** | Pengembang Sistem / Tim Capstone Project |

---

### 2. AKTOR & PROFIL PENGGUNA PENGUJIAN

1. **Guest / Tamu:** Pengguna umum tanpa sesi masuk yang mencoba mengakses rute internal aplikasi.
2. **Petugas Perpustakaan (`PETUGAS`):** Akun staf operasional perpustakaan dengan hak akses layanan sirkulasi dan katalog.
3. **Administrator (`ADMIN`):** Akun kepala perpustakaan/admin dengan hak akses penuh, manajemen staf, dan konfigurasi aturan sistem.

---

### 3. MATRIKS SKENARIO PENGUJIAN BLACK BOX

#### 3.1. MODUL 1: PENGUJIAN FITUR AUTENTIKASI (KODE: TC-AUTH)
Fokus: Menguji kehandalan proses masuk (*login*), validasi input kredensial, proteksi akun nonaktif, pengelolaan sesi *remember me*, dan proses keluar sistem (*logout*).

| Kode Uji | Skenario Pengujian | Langkah Pengujian / Data Masukan | Hasil yang Diharapkan | Hasil Pengujian | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-AUTH-01** | Validasi form login kosong | Klik tombol **"Masuk ke Sistem"** tanpa mengisi field Username dan Password | Sistem menolak submit dan menampilkan pesan error validasi Zod: *"Username wajib diisi"* dan *"Kata sandi wajib diisi"*. | Sesuai ekspektasi. Form tidak terkirim dan pesan error muncul di bawah masing-masing input. | **VALID** |
| **TC-AUTH-02** | Login dengan username tidak terdaftar | 1. Username: `pengguna_asing`<br>2. Password: `password123`<br>3. Klik **"Masuk ke Sistem"** | Sistem menolak autentikasi dan menampilkan notifikasi kesalahan kredensial: *"Username atau kata sandi tidak sesuai"*. | Muncul peringatan kredensial salah, pengguna tetap di halaman login. | **VALID** |
| **TC-AUTH-03** | Login dengan kata sandi salah | 1. Username: `admin`<br>2. Password: `passwordsalah`<br>3. Klik **"Masuk ke Sistem"** | Verifikasi hash bcrypt gagal. Sistem menampilkan pesan: *"Username atau kata sandi tidak sesuai"*. | Pesan error muncul, password salah ditolak. | **VALID** |
| **TC-AUTH-04** | Login dengan akun berstatus Nonaktif | 1. Username: Akun staf dengan status `INACTIVE`<br>2. Password benar<br>3. Klik **"Masuk ke Sistem"** | Sistem menolak akses dan menampilkan pesan error otoritas: *"Akun Anda dinonaktifkan. Silakan hubungi Administrator"*. | Login diblokir secara terproteksi, tidak ada sesi yang diterbitkan. | **VALID** |
| **TC-AUTH-05** | Login berhasil tanpa fitur Remember Me | 1. Username: `admin`<br>2. Password: `admin123`<br>3. Opsi "Ingat sesi" = *Tidak dicentang*<br>4. Klik **"Masuk ke Sistem"** | Kredensial terverifikasi, JWT token diterbitkan, sesi dibuat di database dengan durasi 7 hari, dan pengguna diarahkan ke `/dashboard`. | Login berhasil, redirect mulus ke `/dashboard`, sesi tersimpan 7 hari. | **VALID** |
| **TC-AUTH-06** | Login berhasil dengan fitur Remember Me | 1. Username: `petugas`<br>2. Password: `petugas123`<br>3. Opsi "Ingat sesi" = *Dicentang*<br>4. Klik **"Masuk ke Sistem"** | Kredensial valid, sesi diterbitkan di database dengan masa berlaku panjang (30 hari), dan pengguna diarahkan ke `/dashboard`. | Berhasil masuk, cookie dan database session tercatat berdurasi 30 hari. | **VALID** |
| **TC-AUTH-07** | Pengujian tombol sembunyikan/tampilkan kata sandi | 1. Masukkan kata sandi di field password<br>2. Klik ikon mata (*Toggle Password*) | Tipe input berganti dari `password` (tersensor) menjadi `text` (terbaca), dan berganti kembali saat diklik ulang. | Ikon dan karakter input berubah sesuai interaksi pengguna. | **VALID** |
| **TC-AUTH-08** | Pembatalan modal logout | 1. Klik ikon tombol Keluar di Sidebar<br>2. Modal konfirmasi keluar muncul<br>3. Klik tombol **"Batal"** atau klik area luar modal | Modal dialog menutup dengan animasi transisi yang mulus (*no flicker*), pengguna tetap berada di dashboard, sesi tidak terputus. | Modal tertutup rapi tanpa kedipan layar, sesi tetap aman. | **VALID** |
| **TC-AUTH-09** | Konfirmasi logout dan pencabutan sesi | 1. Buka modal logout<br>2. Klik tombol **"Ya, Keluar"** | Server Action mencabut sesi aktif di tabel `user_sessions` (`revoked_at` tercatat), cookie dibersihkan, dan dialihkan ke `/login`. | Sesi berhasil ditutup di database dan browser, diarahkan ke `/login`. | **VALID** |

---

#### 3.2. MODUL 2: PENGUJIAN FITUR AUTORISASI & RBAC (KODE: TC-AUTHZ)
Fokus: Menguji penegakan hak akses berbasis peran (*Role-Based Access Control*), pencegahan akses liar oleh tamu, dan isolasi fungsionalitas antar peran.

| Kode Uji | Skenario Pengujian | Langkah Pengujian / Data Masukan | Hasil yang Diharapkan | Hasil Pengujian | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-AUTHZ-01** | Akses rute dashboard tanpa login (*Unauthenticated*) | Ketikkan langsung URL `http://localhost:3000/dashboard` pada bilah alamat browser saat sesi kosong | Middleware mendeteksi ketiadaan token autentikasi dan langsung mengalihkan rute ke `/login`. | Pengguna otomatis dialihkan ke halaman login. | **VALID** |
| **TC-AUTHZ-02** | Akses halaman login saat sudah memiliki sesi aktif | Akses URL `http://localhost:3000/login` saat pengguna sedang dalam keadaan login | Middleware mendeteksi sesi valid dan mengalihkan pengguna kembali ke `/dashboard`. | Pengguna dialihkan langsung ke dashboard tanpa perlu login ulang. | **VALID** |
| **TC-AUTHZ-03** | Pembatasan akses halaman Konfigurasi Sistem untuk Petugas | 1. Login sebagai staf dengan peran `PETUGAS`<br>2. Ketikkan URL `http://localhost:3000/dashboard/settings` | Server Component guard memverifikasi bahwa peran bukan `ADMIN`, akses ditolak, dan diarahkan kembali ke `/dashboard`. | Petugas terlempar kembali ke `/dashboard`, konfigurasi tidak bocor. | **VALID** |
| **TC-AUTHZ-04** | Pembatasan akses halaman Manajemen Pengguna untuk Petugas | 1. Login sebagai staf dengan peran `PETUGAS`<br>2. Buka URL `http://localhost:3000/dashboard/users` | Akses dicegat oleh fungsi proteksi peran `requireRole(["ADMIN"])` dan dialihkan ke `/dashboard`. | Akses ditolak, petugas tidak dapat melihat data akun staf lain. | **VALID** |
| **TC-AUTHZ-05** | Akses penuh halaman Konfigurasi Sistem oleh Administrator | 1. Login sebagai `ADMIN`<br>2. Buka menu Sistem Manajemen (`/dashboard/settings`) | Halaman terbuka secara penuh, menampilkan kartu aturan peminjaman, perpanjangan, simulasi, dan riwayat audit. | Halaman ter-render sempurna dengan seluruh kontrol aktif. | **VALID** |
| **TC-AUTHZ-06** | Penegakan autorisasi pada Server Action mutasi | Panggilan Server Action `updateSystemSettingsAction` menggunakan session token milik peran `PETUGAS` | Server Action memvalidasi peran via guard, menggagalkan mutasi, dan membatalkan transaksi basis data. | Server Action mengembalikan error otorisasi, data database utuh. | **VALID** |

---

#### 3.3. MODUL 3: PENGUJIAN FITUR SISTEM MANAJEMEN & KONFIGURASI (KODE: TC-SET)
Fokus: Menguji fungsionalitas pemuatan konfigurasi dinamis, pemilihan preset cepat, validasi batas nilai (*boundary*), deteksi form kotor (*dirty check*), transaksi *batch upsert*, dan pemulihan ke nilai acuan default PRD.

| Kode Uji | Skenario Pengujian | Langkah Pengujian / Data Masukan | Hasil yang Diharapkan | Hasil Pengujian | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-SET-01** | Pemuatan data aturan aktif dari database PostgreSQL | Masuk ke menu `/dashboard/settings` sebagai Administrator | Sistem menampilkan nilai aktif dari tabel `system_settings` (Batas Buku, Durasi Pinjam, Batas Perpanjang, Durasi Perpanjang) dan waktu perbaruan terakhir secara akurat. | Seluruh nilai terisi otomatis sesuai rekaman database terakhir. | **VALID** |
| **TC-SET-02** | Penggunaan tombol pintas (*Quick Preset Buttons*) | Klik tombol pintas preset: `[3 Buku]`, `[14 Hari]`, `[2x]`, dan `[+14 Hari]` | Nilai kotak input angka dan teks ringkasan (*badge value*) di pojok kanan atas field langsung terisi otomatis sesuai angka preset. | Input terisi presisi dan badge indikator berubah sesuai tombol yang diklik. | **VALID** |
| **TC-SET-03** | Perhitungan simulasi aturan transaksi sirkulasi | Ubah nilai Durasi Pinjam = `14 Hari` dan Tambahan Perpanjangan = `7 Hari` | Kartu "Aturan Transaksi" secara reaktif menghitung dan memperbarui estimasi tanggal peminjaman, jatuh tempo, dan perpanjangan baru. | Tanggal simulasi dihitung ulang secara reaktif dan tepat waktu. | **VALID** |
| **TC-SET-04** | Pengujian batas nilai minimum (*Boundary Value - Lower Limit*) | Masukkan angka `0` pada field "Batas Maksimal Buku Dipinjam" (Batas Bawah: 1) | Skema validasi Zod menolak nilai dan menampilkan pesan: *"Minimal peminjaman adalah 1 buku"*. | Validasi batas bawah terpicu, form tidak dapat disimpan. | **VALID** |
| **TC-SET-05** | Pengujian batas nilai maksimum (*Boundary Value - Upper Limit*) | Masukkan angka `65` pada field "Durasi Standar Peminjaman" (Batas Atas: 60) | Skema validasi Zod menolak nilai dan menampilkan pesan: *"Maksimal durasi peminjaman adalah 60 hari"*. | Validasi batas atas terpicu, nilai di luar rentang ditolak. | **VALID** |
| **TC-SET-06** | Pengujian deteksi form belum berubah (*Dirty State Check*) | Buka halaman settings dan perhatikan tombol "Simpan Perubahan" sebelum melakukan interaksi | Tombol **"Simpan Perubahan"** dalam kondisi nonaktif (*disabled*), mencegah pengiriman mutasi query yang tidak perlu ke database. | Tombol nonaktif (*disabled*) dan tidak dapat diklik saat form bersih. | **VALID** |
| **TC-SET-07** | Pengujian penyimpanan konfigurasi baru (*Batch Upsert Transaction*) | 1. Ubah Batas Pinjam = `3`, Durasi Pinjam = `10 Hari`<br>2. Tombol simpan menjadi aktif<br>3. Klik **"Simpan Perubahan"** | Sistem mengeksekusi batch upsert atomik ke tabel `system_settings`, menampilkan feedback notifikasi sukses (*Toast*), dan memperbarui riwayat audit. | Data tersimpan di Postgres, toast sukses muncul, audit trail terupdate. | **VALID** |
| **TC-SET-08** | Pembatalan modal pemulihan default (*Reset Defaults Dialog*) | 1. Klik tombol **"Kembalikan ke Default"**<br>2. Modal konfirmasi peringatan muncul<br>3. Klik tombol **"Batal"** | Modal tertutup secara halus tanpa kedipan (*no flicker*), nilai form tidak berubah, dan database tidak dimutasi. | Modal tertutup bersih, angka form tetap pada nilai yang sedang disunting. | **VALID** |
| **TC-SET-09** | Pemulihan aturan sistem ke acuan standar PRD | 1. Buka modal reset default<br>2. Klik tombol **"Ya, Pulihkan Default"** | Seluruh konfigurasi dipulihkan ke standar PRD (2 Buku, 7 Hari, 1x Perpanjang, 7 Hari Tambahan), disimpan ke basis data, dan memicu revalidasi UI. | Form dan basis data berhasil dipulihkan ke konfigurasi standar default. | **VALID** |

---

### 4. REKAPITULASI HASIL PENGUJIAN

| No | Modul Fungsional | Total Kasus Uji | Jumlah Valid | Jumlah Tidak Valid | Persentase Keberhasilan |
| :---: | :--- | :---: | :---: | :---: | :---: |
| 1 | Modul Autentikasi Pengguna (`TC-AUTH`) | 9 | 9 | 0 | 100% |
| 2 | Modul Autorisasi & RBAC (`TC-AUTHZ`) | 6 | 6 | 0 | 100% |
| 3 | Modul Sistem Manajemen & Konfigurasi (`TC-SET`) | 9 | 9 | 0 | 100% |
| **TOTAL** | **Seluruh Kasus Uji** | **24** | **24** | **0** | **100%** |

---

### 5. KESIMPULAN PENGUJIAN
Berdasarkan hasil pengujian *Black Box Testing* yang telah dilakukan terhadap seluruh skenario fungsionalitas pada fitur Autentikasi, Autorisasi (*Role-Based Access Control*), dan Sistem Manajemen/Konfigurasi Perpustakaan, diperoleh tingkat keberhasilan **100% (24 kasus uji berstatus VALID)**. Sistem telah memenuhi seluruh kriteria penerimaan (*acceptance criteria*) yang didefinisikan pada dokumen spesifikasi kebutuhan (*Product Requirements Document / PRD*), aman dari akses tanpa izin, dan bebas dari kendala antarmuka (*UI glitch / hydration errors*).
