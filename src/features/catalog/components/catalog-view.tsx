"use client";
import { useState } from "react";
import { Badge, EmptyState, Pagination, inputCls } from "@/components/library/primitives";
import { useDebounce } from "@/hooks/use-debounce";
import type { BookSummary } from "@/features/books/types";
import { useCatalogBooks, useCatalogShelves, useCatalogStats } from "../hooks/use-catalog";

const PAGE_SIZE = 12;

function Availability({ counts }: { counts: BookSummary["counts"] }) {
  if (counts.total === 0) return <Badge>Belum ada eksemplar</Badge>;
  if (counts.available === 0) return <Badge tone="red">Sedang dipinjam / tidak tersedia</Badge>;
  return <Badge tone="green">{counts.available} dari {counts.total} tersedia</Badge>;
}

function BookCard({ book }: { book: BookSummary }) {
  return (
    <article className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div>
        <h3 className="font-semibold leading-snug text-slate-900">{book.title}</h3>
        <p className="mt-1 text-sm text-slate-600">{book.author ?? "Pengarang tidak diketahui"}</p>
      </div>
      <dl className="grid grid-cols-2 gap-2 text-xs text-slate-500">
        <div>
          <dt className="font-medium text-slate-400">Tahun</dt>
          <dd className="text-slate-700">{book.publicationYear ?? "—"}</dd>
        </div>
        <div>
          <dt className="font-medium text-slate-400">Lokasi rak</dt>
          <dd className="text-slate-700">{book.shelf ? `${book.shelf.code} · ${book.shelf.name}` : "Belum ditentukan"}</dd>
        </div>
        {book.edition && (
          <div className="col-span-2">
            <dt className="font-medium text-slate-400">Edisi</dt>
            <dd className="text-slate-700">{book.edition}</dd>
          </div>
        )}
      </dl>
      <div className="mt-auto">
        <Availability counts={book.counts} />
      </div>
    </article>
  );
}

export function CatalogView() {
  const [q, setQ] = useState("");
  const [shelfId, setShelfId] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [page, setPage] = useState(1);
  const debouncedQ = useDebounce(q, 300);

  const stats = useCatalogStats();
  const shelves = useCatalogShelves();
  const books = useCatalogBooks({
    q: debouncedQ || undefined,
    shelfId: shelfId || undefined,
    availability: onlyAvailable ? "available" : "all",
    page,
    pageSize: PAGE_SIZE,
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Katalog Perpustakaan</h1>
        <p className="text-sm text-slate-600">Cari buku berdasarkan judul atau pengarang. Tidak perlu login.</p>
      </header>

      <div className="grid grid-cols-3 gap-3">
        {[
          ["Judul buku", stats.data?.titles],
          ["Total eksemplar", stats.data?.copies],
          ["Tersedia", stats.data?.available],
        ].map(([label, value]) => (
          <div key={label as string} className="rounded-xl border border-slate-200 bg-white p-3 text-center">
            <div className="text-xl font-bold text-emerald-700">{value ?? "…"}</div>
            <div className="text-xs text-slate-500">{label}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="Cari judul atau pengarang…"
          aria-label="Cari buku"
          className={inputCls + " md:flex-1"}
        />
        <select
          value={shelfId}
          onChange={(e) => {
            setShelfId(e.target.value);
            setPage(1);
          }}
          aria-label="Filter rak"
          className={inputCls + " md:w-56"}
        >
          <option value="">Semua rak</option>
          {shelves.data?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.code} · {s.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => {
              setOnlyAvailable(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 accent-emerald-700"
          />
          Hanya yang tersedia
        </label>
      </div>

      {books.isError ? (
        <EmptyState title="Gagal memuat katalog" hint={(books.error as Error).message} />
      ) : books.isLoading ? (
        <p className="py-12 text-center text-sm text-slate-500">Memuat katalog…</p>
      ) : books.data && books.data.items.length > 0 ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {books.data.items.map((b) => (
              <BookCard key={b.id} book={b} />
            ))}
          </div>
          <Pagination page={page} pageSize={PAGE_SIZE} total={books.data.total} onPageChange={setPage} />
        </>
      ) : (
        <EmptyState title="Buku tidak ditemukan" hint="Coba kata kunci lain atau hapus filter." />
      )}
    </div>
  );
}
