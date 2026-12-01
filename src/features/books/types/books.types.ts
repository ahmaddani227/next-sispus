import type { BookSummary } from "../types";

export type BookStatus = "active" | "inactive";

/** Baris pada tabel Data Buku: ringkasan dari API + status aktif untuk tampilan. */
export interface BookItem {
  id: string;
  title: string;
  author: string | null;
  edition: string | null;
  publicationYear: number | null;
  shelfId: string | null;
  shelfCode: string | null;
  shelfName: string | null;
  firstCopyCode: string | null;
  status: BookStatus;
  totalCopies: number;
  availableCopies: number;
  borrowedCopies: number;
  damagedCopies: number;
  lostCopies: number;
}

export function toBookItem(b: BookSummary): BookItem {
  return {
    id: b.id,
    title: b.title,
    author: b.author,
    edition: b.edition,
    publicationYear: b.publicationYear,
    shelfId: b.shelfId,
    shelfCode: b.shelf?.code ?? null,
    shelfName: b.shelf?.name ?? null,
    firstCopyCode: b.firstCopyCode,
    status: b.isActive ? "active" : "inactive",
    totalCopies: b.counts.total,
    availableCopies: b.counts.available,
    borrowedCopies: b.counts.borrowed,
    damagedCopies: b.counts.damaged,
    lostCopies: b.counts.lost,
  };
}

export interface BookFilterState {
  search: string;
  status: "all" | "active" | "inactive";
  shelf: string; // "all" atau id rak
}

/** Data form tambah/edit buku (kolom tabel books + jumlah eksemplar awal saat tambah). */
export interface BookFormData {
  id?: string;
  title: string;
  author?: string;
  edition?: string;
  publicationYear?: number | null;
  shelfId: string;
  initialCopies?: number;
  /** Hanya saat tambah: false = simpan sebagai draf. */
  isActive?: boolean;
}

export interface ShelfOption {
  id: string;
  code: string;
  name: string;
  description?: string | null;
}
