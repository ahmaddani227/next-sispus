"use client";
import Link from "next/link";
import { useState } from "react";
import { Badge, Button, EmptyState, Modal, Pagination, inputCls } from "@/components/library/primitives";
import { useDebounce } from "@/hooks/use-debounce";
import { useShelves } from "@/features/shelves/hooks/use-shelves";
import { useBooks, useDeleteBook } from "../hooks/use-books";
import type { BookSummary } from "../types";
import { BookFormDialog } from "./book-form-dialog";
import { CopiesDialog } from "./copies-dialog";

const PAGE_SIZE = 20;

export function BooksView() {
  const [q, setQ] = useState("");
  const [shelfId, setShelfId] = useState("");
  const [availability, setAvailability] = useState<"all" | "available">("all");
  const [page, setPage] = useState(1);
  const dq = useDebounce(q, 300);

  const shelves = useShelves();
  const books = useBooks({ q: dq || undefined, shelfId: shelfId || undefined, availability, page, pageSize: PAGE_SIZE });
  const del = useDeleteBook();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<BookSummary | null>(null);
  const [copiesId, setCopiesId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<BookSummary | null>(null);

  const openForm = (b: BookSummary | null) => {
    setEditing(b);
    setFormOpen(true);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Manajemen Buku</h1>
          <p className="text-sm text-slate-500">Kelola judul buku, eksemplar, dan lokasi rak.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/books/import" className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Import Excel/CSV
          </Link>
          <Button onClick={() => openForm(null)}>+ Tambah Buku</Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 md:flex-row">
        <input
          type="search"
          placeholder="Cari judul atau pengarang…"
          aria-label="Cari buku"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          className={inputCls + " md:flex-1"}
        />
        <select aria-label="Filter rak" value={shelfId} onChange={(e) => { setShelfId(e.target.value); setPage(1); }} className={inputCls + " md:w-56"}>
          <option value="">Semua rak</option>
          {shelves.data?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.code} · {s.name}
            </option>
          ))}
        </select>
        <select aria-label="Filter ketersediaan" value={availability} onChange={(e) => { setAvailability(e.target.value as "all" | "available"); setPage(1); }} className={inputCls + " md:w-48"}>
          <option value="all">Semua stok</option>
          <option value="available">Ada yang tersedia</option>
        </select>
      </div>

      {books.isError ? (
        <EmptyState title="Gagal memuat data" hint={(books.error as Error).message} />
      ) : books.isLoading ? (
        <p className="py-12 text-center text-sm text-slate-500">Memuat…</p>
      ) : books.data && books.data.items.length > 0 ? (
        <>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Judul</th>
                  <th className="hidden px-4 py-3 md:table-cell">Pengarang</th>
                  <th className="hidden px-4 py-3 sm:table-cell">Tahun</th>
                  <th className="hidden px-4 py-3 lg:table-cell">Rak</th>
                  <th className="px-4 py-3">Eksemplar</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {books.data.items.map((b) => (
                  <tr key={b.id} className="align-top hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{b.title}</div>
                      {b.edition && <div className="text-xs text-slate-500">Edisi: {b.edition}</div>}
                      <div className="text-xs text-slate-500 md:hidden">{b.author}</div>
                    </td>
                    <td className="hidden px-4 py-3 text-slate-600 md:table-cell">{b.author ?? "—"}</td>
                    <td className="hidden px-4 py-3 text-slate-600 sm:table-cell">{b.publicationYear ?? "—"}</td>
                    <td className="hidden px-4 py-3 lg:table-cell">{b.shelf ? <Badge tone="blue">{b.shelf.code}</Badge> : <span className="text-slate-400">—</span>}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        <Badge tone="green">{b.counts.available} tersedia</Badge>
                        <Badge>{b.counts.total} total</Badge>
                        {b.counts.borrowed > 0 && <Badge tone="blue">{b.counts.borrowed} dipinjam</Badge>}
                        {b.counts.damaged > 0 && <Badge tone="amber">{b.counts.damaged} rusak</Badge>}
                        {b.counts.lost > 0 && <Badge tone="red">{b.counts.lost} hilang</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setCopiesId(b.id)}>Eksemplar</Button>
                        <Button variant="ghost" size="sm" onClick={() => openForm(b)}>Ubah</Button>
                        <Button variant="ghost" size="sm" onClick={() => setToDelete(b)}>Hapus</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pageSize={PAGE_SIZE} total={books.data.total} onPageChange={setPage} />
        </>
      ) : (
        <EmptyState title="Belum ada buku" hint="Tambah buku satu per satu atau import dari file Excel/CSV." />
      )}

      <BookFormDialog open={formOpen} book={editing} onClose={() => setFormOpen(false)} />
      <CopiesDialog bookId={copiesId} onClose={() => setCopiesId(null)} />

      <Modal
        open={!!toDelete}
        title="Hapus buku?"
        onClose={() => setToDelete(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setToDelete(null)}>Batal</Button>
            <Button variant="danger" disabled={del.isPending} onClick={() => toDelete && del.mutate(toDelete.id, { onSettled: () => setToDelete(null) })}>
              Hapus
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          “{toDelete?.title}” akan dihapus. Buku yang sudah memiliki eksemplar tidak dapat dihapus agar histori peminjaman tetap terjaga.
        </p>
      </Modal>
    </div>
  );
}
