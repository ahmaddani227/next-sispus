import type { BookSummary } from "@/features/books/types/books.types"
import type { CatalogShelf } from "../services/catalog.service"
import type { Book, ZoneInfo } from "../types/catalog.types"

export function mapBook(b: BookSummary): Book {
  const y = b.publicationYear
  return {
    id: b.id,
    title: b.title,
    callNumber: b.firstCopyCode ?? "—",
    author: b.author ?? "Pengarang tidak diketahui",
    edition: b.edition,
    year: y ? String(y) : "—",
    badgeLabel: b.shelf ? b.shelf.name : "Belum ada rak",
    location: b.shelf ? `${b.shelf.code} - ${b.shelf.name}` : "Lokasi rak belum ditentukan",
    shelfId: b.shelfId,
    status: b.counts.available > 0 ? "tersedia" : "dipinjam",
    tahunRange: y && y >= 2023 ? "2023-2024" : y && y >= 2020 ? "2020-2022" : "klasik",
    availableCopies: b.counts.available,
    totalCopies: b.counts.total,
  }
}

export function mapZone(s: CatalogShelf): ZoneInfo {
  return {
    id: s.id,
    badge: s.code,
    title: `Zona Rak ${s.code}: ${s.name}`,
    shortTitle: s.name,
    fillRate: `${s.bookCount} Judul`,
    description: s.description || `${s.bookCount} judul • ${s.copyCount} eksemplar`,
    bookCount: s.bookCount,
    copyCount: s.copyCount,
    availableCount: s.availableCount,
  }
}
