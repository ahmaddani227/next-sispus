export const COPY_STATUSES = ["AVAILABLE", "BORROWED", "DAMAGED", "LOST"] as const;
export type CopyStatus = (typeof COPY_STATUSES)[number];

/** Status yang boleh diubah manual oleh petugas. BORROWED hanya diatur modul peminjaman. */
export const MANUAL_COPY_STATUSES = ["AVAILABLE", "DAMAGED", "LOST"] as const;
export type ManualCopyStatus = (typeof MANUAL_COPY_STATUSES)[number];

export const COPY_STATUS_LABEL: Record<CopyStatus, string> = {
  AVAILABLE: "Tersedia",
  BORROWED: "Dipinjam",
  DAMAGED: "Rusak",
  LOST: "Hilang",
};

export interface ShelfRef {
  id: string;
  code: string;
  name: string;
}

export interface CopyCounts {
  total: number;
  available: number;
  borrowed: number;
  damaged: number;
  lost: number;
}

export interface BookSummary {
  id: string;
  isActive: boolean;
  /** No Buku (copy_code) pertama, untuk kolom "No Buku" pada tabel. */
  firstCopyCode: string | null;
  title: string;
  author: string | null;
  edition: string | null;
  publicationYear: number | null;
  shelfId: string | null;
  shelf: ShelfRef | null;
  counts: CopyCounts;
}

export interface BookCopy {
  id: string;
  bookId: string;
  copyCode: string;
  status: CopyStatus;
  createdAt: string;
  updatedAt: string;
  canDelete?: boolean;
}

export interface BookDetail extends BookSummary {
  copies: BookCopy[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface BookPayload {
  title: string;
  author: string | null;
  edition: string | null;
  publicationYear: number | null;
  shelfId: string | null;
}

export interface BookListParams {
  q?: string;
  shelfId?: string;
  availability?: "all" | "available";
  status?: "all" | "active" | "inactive";
  page?: number;
  pageSize?: number;
}

export interface BookStats {
  titles: number;
  copies: number;
  available: number;
  borrowed: number;
  damaged: number;
  lost: number;
  activeTitles: number;
}

/* ---- Import ---- */
export type ImportRowStatus = "VALID" | "WARNING" | "ERROR";
export interface ImportMessage {
  level: "error" | "warning";
  text: string;
}
export interface ImportRow {
  rowNumber: number; // nomor baris di file (baris 1 = header)
  title: string;
  author: string | null;
  publicationYear: number | null;
  copyCode: string | null;
  edition: string | null;
  shelfCode: string | null;
  shelfId: string | null;
  messages: ImportMessage[];
  status: ImportRowStatus;
}
export interface ImportSummary {
  totalRows: number;
  valid: number;
  warning: number;
  error: number;
  importable: number;
  distinctBooks: number;
}
export interface ImportColumns {
  mapping: Record<string, string>;
  ignored: string[];
  unknown: string[];
}
export interface ImportPreview {
  columns: ImportColumns;
  fileWarnings: string[];
  summary: ImportSummary;
  rows: ImportRow[];
}
export interface ImportResult {
  createdBooks: number;
  matchedBooks: number;
  createdCopies: number;
  skippedRows: number;
  skipped: { rowNumber: number; reason: string }[];
}

/* ---- UI View Models ---- */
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
