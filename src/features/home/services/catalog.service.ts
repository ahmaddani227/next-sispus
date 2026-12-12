import { prisma } from "@/lib/prisma";

export interface CatalogStats {
  titles: number;
  copies: number;
  available: number;
  borrowed: number;
}

export async function getCatalogStats(): Promise<CatalogStats> {
  // Katalog publik hanya menghitung judul yang aktif; eksemplar rusak/hilang tidak ikut koleksi beredar.
  const [titles, copyGroups] = await Promise.all([
    prisma.book.count({ where: { isActive: true } }),
    prisma.bookCopy.groupBy({
      by: ["status"],
      where: {
        book: { isActive: true },
        status: { in: ["AVAILABLE", "BORROWED"] },
      },
      _count: { _all: true },
    }),
  ]);
  const available = copyGroups.find((g) => g.status === "AVAILABLE")?._count._all ?? 0;
  const borrowed = copyGroups.find((g) => g.status === "BORROWED")?._count._all ?? 0;
  return { titles, copies: available + borrowed, available, borrowed };
}

export interface CatalogShelf {
  id: string;
  code: string;
  name: string;
  description: string | null;
  /** Jumlah judul aktif di rak ini. */
  bookCount: number;
  copyCount: number;
  availableCount: number;
}

/** Daftar rak untuk filter & peta rak katalog publik (kode, nama, dan ringkasan isi rak). */
export async function listCatalogShelves(): Promise<CatalogShelf[]> {
  const rows = await prisma.shelf.findMany({
    orderBy: { code: "asc" },
    select: {
      id: true,
      code: true,
      name: true,
      description: true,
      books: { where: { isActive: true }, select: { copies: { select: { status: true } } } },
    },
  });
  return rows.map(({ books, ...s }) => {
    const copies = books.flatMap((b) => b.copies);
    return {
      ...s,
      bookCount: books.length,
      copyCount: copies.length,
      availableCount: copies.filter((c) => c.status === "AVAILABLE").length,
    };
  });
}
