-- Kolom untuk fitur "Nonaktifkan buku". Cara termudah: `npx prisma db push`.
-- Atau jalankan manual di Supabase SQL Editor:
ALTER TABLE books ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
CREATE INDEX IF NOT EXISTS idx_books_is_active ON books(is_active);
