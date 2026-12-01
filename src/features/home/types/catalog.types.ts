export type BookStatus = "semua" | "tersedia" | "dipinjam"
export type BookTahun = "semua" | "2023-2024" | "2020-2022" | "klasik"

/** Buku pada katalog publik — dipetakan dari data database (books, book_copies, shelves). */
export interface Book {
  id: string
  title: string
  /** No Buku (kode eksemplar pertama). */
  callNumber: string
  author: string
  edition: string | null
  year: string
  badgeLabel: string
  location: string
  shelfId: string | null
  status: "tersedia" | "dipinjam"
  tahunRange: Exclude<BookTahun, "semua">
  availableCopies: number
  totalCopies: number
  returnEstimate?: string
}

export interface CatalogFilterState {
  searchQuery: string
  /** id rak, atau "semua" */
  shelfId: string
  status: BookStatus
  tahun: BookTahun
}

/** Zona rak pada peta — dibentuk dari tabel shelves. */
export interface ZoneInfo {
  id: string
  badge: string
  title: string
  shortTitle: string
  fillRate: string
  description: string
  bookCount: number
  copyCount: number
  availableCount: number
}
