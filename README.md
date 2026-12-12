# SIPUS Ar-Rasyid (`next-sispus`)

Sistem Informasi Perpustakaan (SIPUS) berbasis web untuk manajemen koleksi buku, data siswa, sirkulasi peminjaman, pengembalian, perpanjangan, riwayat transaksi, serta penanganan sanksi keterlambatan dan kewajiban buku rusak/hilang.

Dibangun dengan **Next.js 16 (App Router)**, **React 19**, **Prisma ORM 7**, **PostgreSQL**, dan **Tailwind CSS v4 + shadcn/ui**.

---

## Fitur Utama

### 1. Katalog Publik (`/`)
- Pencarian judul buku, pengarang, kode eksemplar, serta filter berdasarkan rak dan ketersediaan.
- Menampilkan ringkasan statistik koleksi aktif dan peta rak secara real-time dari database tanpa perlu login.

### 2. Dashboard Ringkasan (`/dashboard`)
- 9 kartu metrik dinamis: total judul buku, total eksemplar fisik, buku tersedia, buku dipinjam, buku rusak, buku hilang, peminjaman aktif, siswa ter-skorsing, dan kewajiban penggantian aktif.
- Tabel transaksi & sirkulasi terbaru dengan tautan cepat ke halaman **Riwayat Transaksi**.

### 3. Manajemen Koleksi & Master Data
- **Buku & Eksemplar (`/dashboard/books`):** Tambah/edit/nonaktifkan judul buku, kelola eksemplar fisik (`AVAILABLE`, `BORROWED`, `DAMAGED`, `LOST`), penomoran eksemplar otomatis/manual, dan hapus eksemplar yang belum pernah dipinjam.
- **Manajemen Rak (`/dashboard/shelves`):** Kelola kode, nama, dan deskripsi rak beserta jumlah buku di tiap rak.
- **Data Kelas (`/dashboard/classes`):** Kelola daftar kelas per tahun ajaran dan status aktif/nonaktif kelas.
- **Data Siswa (`/dashboard/students`):** Kelola biodata siswa (NIS, nama, kelas, status), detail riwayat pinjam & tingkat ketepatan waktu, serta import data siswa secara massal dari spreadsheet (`.xlsx`).

### 4. Sirkulasi Perpustakaan
- **Peminjaman (`/dashboard/loans`):** Pencatatan transaksi peminjaman dengan verifikasi kelayakan siswa otomatis (status aktif, bebas skorsing, bebas kewajiban pending, dan kuota `MAX_ACTIVE_LOANS`), pemisahan pilihan judul & eksemplar, tambah siswa cepat, edit detail pinjaman, serta pembatalan transaksi aktif.
- **Pengembalian (`/dashboard/returns`):** Pemrosesan pengembalian eksemplar secara atomik dalam satu transaksi database. Otomatis menghitung hari keterlambatan, menerbitkan sanksi skorsing jika terlambat, dan membuat kewajiban perbaikan/penggantian jika buku rusak atau hilang.
- **Perpanjangan (`/dashboard/loan-extensions`):** Perpanjangan tanggal jatuh tempo dengan validasi batas maksimal perpanjangan (`MAX_LOAN_EXTENSIONS`) dan kelayakan siswa, edit catatan perpanjangan, pembatalan perpanjangan terbaru, detail histori, serta penghapusan histori yang sudah selesai.
- **Riwayat Transaksi (`/dashboard/transactions`):** Arsip seluruh transaksi sirkulasi lengkap dengan filter status, kelas, dan ketepatan waktu, modal detail transaksi (termasuk histori perpanjangan, sanksi, dan kewajiban terkait), serta hapus arsip yang sudah selesai dan bebas referensi `onDelete: Restrict`.

### 5. Manajemen Kasus (`/dashboard/cases`)
- **Kewajiban Buku:** Verifikasi penyelesaian perbaikan (`REPAIR`) atau penggantian buku baru (`REPLACE_BOOK` dengan pembuatan eksemplar pengganti otomatis), serta hapus arsip kewajiban yang sudah selesai.
- **Skorsing:** Sinkronisasi otomatis status skorsing yang sudah melewati masa berlaku (`ACTIVE` → `COMPLETED`) dan hapus arsip skorsing yang sudah berakhir.

### 6. Administrasi Sistem *(Khusus Admin)*
- **Manajemen Pengguna (`/dashboard/users`):** Kelola akun `ADMIN` dan `PETUGAS`, ubah kata sandi (otomatis mencabut seluruh sesi aktif), aktif/nonaktifkan akun, dan proteksi hapus akun yang memiliki riwayat transaksi.
- **Pengaturan Sistem (`/dashboard/settings`):** Konfigurasi dinamis aturan sirkulasi:
  - `MAX_ACTIVE_LOANS` — Batas maksimal buku aktif per siswa (default: `2`)
  - `DEFAULT_LOAN_DAYS` — Durasi peminjaman standar dalam hari (default: `7`)
  - `MAX_LOAN_EXTENSIONS` — Batas maksimal perpanjangan per buku (default: `1`)
  - `DEFAULT_EXTENSION_DAYS` — Tambahan durasi perpanjangan default dalam hari (default: `7`)

---

## Tech Stack

| Lapisan | Teknologi |
| :--- | :--- |
| Framework | Next.js `16.3.6` (App Router, Turbopack, Server Components & Server Actions) |
| UI & Styling | React `19`, Tailwind CSS `v4`, shadcn/ui (`@base-ui/react`), Lucide Icons, Sonner, `next-themes` |
| Database & ORM | PostgreSQL, Prisma ORM `7.10.1` (`@prisma/adapter-pg` + `pg`) |
| Validasi & Form | Zod `v4`, React Hook Form (`@hookform/resolvers`) |
| Autentikasi | JWT Access Token (`15m`) + HTTP-only Refresh Token Session di database (`bcrypt`) |
| Testing | Vitest `v3` (Unit & Integration), Playwright (End-to-End) |
| Runtime | Node.js `24.x` |

---

## Struktur Proyek

```text
├── prisma/
│   ├── schema.prisma          # Skema database PostgreSQL, relasi, dan indeks
│   ├── seed.ts                # Seeder data awal (settings, users, master & transaksi)
│   └── generated/prisma/      # Output Prisma Client 7
├── prisma7.config.ts          # Konfigurasi Prisma CLI v7
├── src/
│   ├── app/                   # App Router pages & layouts
│   │   ├── page.tsx           # Katalog publik
│   │   ├── login/             # Halaman login staf
│   │   └── dashboard/         # Halaman dashboard & seluruh modul fitur
│   ├── components/
│   │   ├── ui/                # Primitif komponen shadcn/ui
│   │   ├── shared/            # Komponen reusable lintas halaman (ModalDialog, ConfirmDialog, TableCard, dll.)
│   │   ├── layout/            # Sidebar, header, dan kerangka dashboard
│   │   └── providers/         # ThemeProvider
│   ├── constants/             # Konfigurasi navigasi sidebar & konstanta global
│   ├── features/              # Modul berbasis fitur (arsitektur seragam)
│   │   └── <feature>/
│   │       ├── actions/       # Next.js Server Actions (validasi Zod + auth guard)
│   │       ├── services/      # Logika bisnis & query Prisma
│   │       ├── components/    # Komponen UI khusus fitur
│   │       ├── hooks/         # State & interaksi client
│   │       ├── schemas/       # Skema validasi Zod
│   │       ├── types/         # Definisi tipe TypeScript
│   │       ├── utils/         # Helper murni khusus fitur
│   │       └── index.ts       # Barrel ekspor komponen halaman utama
│   ├── lib/
│   │   ├── prisma.ts          # Singleton PrismaClient + konfigurasi pg connection pool
│   │   ├── auth/              # JWT, cookies, password hashing, session, dan RBAC guard
│   │   ├── circulation/       # Utilitas tanggal WIB, pengaturan sirkulasi, dan sinkronisasi sanksi
│   │   ├── action-result.ts   # Helper standarisasi response & validasi UUID
│   │   └── app-error.ts       # Kelas error aplikasi dengan HTTP status code
│   ├── utils/                 # Helper tanggal UTC/WIB murni
│   └── proxy.ts               # Proteksi route /dashboard/*
└── tests/
    ├── unit/                  # Unit test service, schema, dan utils (Vitest)
    ├── integration/           # Integration test Server Actions (Vitest)
    └── e2e/                   # End-to-End test browser (Playwright)
```

---

## Hak Akses & Rute

| Rute | Akses | Keterangan |
| :--- | :--- | :--- |
| `/` | Publik | Katalog buku perpustakaan |
| `/login` | Publik | Login Admin / Petugas |
| `/dashboard` | `ADMIN`, `PETUGAS` | Ringkasan statistik & transaksi terbaru |
| `/dashboard/books` | `ADMIN`, `PETUGAS` | Manajemen buku & eksemplar fisik |
| `/dashboard/shelves` | `ADMIN`, `PETUGAS` | Manajemen rak buku |
| `/dashboard/classes` | `ADMIN`, `PETUGAS` | Manajemen data kelas |
| `/dashboard/students` | `ADMIN`, `PETUGAS` | Manajemen data siswa & import |
| `/dashboard/loans` | `ADMIN`, `PETUGAS` | Transaksi peminjaman buku |
| `/dashboard/returns` | `ADMIN`, `PETUGAS` | Pemrosesan pengembalian buku |
| `/dashboard/loan-extensions` | `ADMIN`, `PETUGAS` | Perpanjangan masa peminjaman |
| `/dashboard/transactions` | `ADMIN`, `PETUGAS` | Arsip & detail riwayat transaksi |
| `/dashboard/cases` | `ADMIN`, `PETUGAS` | Manajemen sanksi & kewajiban buku |
| `/dashboard/users` | `ADMIN` | Manajemen akun pengguna staf |
| `/dashboard/settings` | `ADMIN` | Pengaturan aturan sirkulasi sistem |

---

## Prasyarat & Instalasi

### 1. Prasyarat
- **Node.js** `24.x` (disarankan sesuai `package.json`)
- **PostgreSQL** (lokal atau managed seperti Supabase PostgreSQL)

### 2. Clone & Install Dependensi
```bash
git clone <repository-url>
cd next-sispus
npm install
```

### 3. Konfigurasi Environment Variable
Buat file `.env` di root proyek:

```env
# Koneksi aplikasi (bisa menggunakan connection pooler / PgBouncer / Supavisor)
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE"

# Koneksi langsung PostgreSQL (dipakai Prisma CLI melalui prisma7.config.ts)
DIRECT_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE"

# Rahasia penandatanganan JWT (wajib diganti dengan string acak panjang di produksi)
JWT_SECRET="ganti-dengan-secret-key-yang-kuat"

# Opsional: konfigurasi connection pool pg (nilai di bawah adalah default)
DB_POOL_MAX=10
DB_IDLE_TIMEOUT_MS=30000
DB_CONNECT_TIMEOUT_MS=10000
DB_QUERY_TIMEOUT_MS=30000
```

### 4. Setup Database & Seed Data Awal
```bash
# Generate Prisma Client
npx prisma generate

# Sinkronkan skema dan indeks ke PostgreSQL
npx prisma db push

# Isi data awal (system_settings, pengguna, kelas, rak, buku, siswa, dan contoh transaksi)
npm run seed
```

#### Akun Bawaan Hasil Seed (Development)
| Role | Username | Password | Status |
| :--- | :--- | :--- | :--- |
| `ADMIN` | `admin` | `admin123` | Aktif |
| `PETUGAS` | `petugas` | `petugas123` | Aktif |
| `PETUGAS` | `petugas_nonaktif` | `petugas123` | Nonaktif (untuk pengujian) |

### 5. Jalankan Aplikasi
```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Daftar Perintah (Scripts)

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server pengembangan Next.js |
| `npm run build` | Generate Prisma Client lalu membuat production build Next.js |
| `npm run start` | Menjalankan hasil production build |
| `npm run lint` | Menjalankan pemeriksaan ESLint |
| `npm run seed` | Mengisi database dengan data awal (`prisma/seed.ts`) |
| `npm test` | Menjalankan seluruh unit & integration test (Vitest) |
| `npm run test:unit` | Menjalankan unit test di `tests/unit/` |
| `npm run test:integration` | Menjalankan integration test di `tests/integration/` |
| `npm run test:watch` | Menjalankan Vitest dalam mode watch |
| `npm run test:e2e` | Menjalankan pengujian End-to-End dengan Playwright |
| `npm run test:e2e:ui` | Membuka antarmuka interaktif Playwright Test Runner |
