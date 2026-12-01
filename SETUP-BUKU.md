# Menjalankan modul Buku & Katalog dengan database

1. `.env` (jangan di-commit) berisi `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET` dari tim.
2. Pastikan tabel sudah ada di Supabase: `npx prisma db push` (atau jalankan SQL schema di PRD bagian 14).
3. Isi akun login awal: `npm run seed`.
4. `npm install` lalu `npm run dev`, login di `/login`.
5. Buka **Data Buku** (`/dashboard/books`), tambah buku, refresh: data tetap ada karena dibaca dari PostgreSQL.

Halaman: `/dashboard/books`, `/dashboard/books/import`, `/dashboard/shelves`, `/katalog` (publik, tanpa login).
Tes: `npm test`.
