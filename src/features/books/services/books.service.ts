import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/app-error";
import type { AddCopiesInput, BookInput, BookQuery, CreateBookInput } from "../schemas/books.schema";
import type { BookStats, BookSummary, ManualCopyStatus, ShelfRef } from "../types/books.types";
import { COPY_PREFIX, generateCopyCodes } from "../utils/copy-code";
import { summarizeCopies } from "../utils/stock";

type BookWhere = NonNullable<NonNullable<Parameters<typeof prisma.book.findMany>[0]>["where"]>;

export function buildBookWhere(q: Pick<BookQuery, "q" | "shelfId" | "availability"> & { status?: BookQuery["status"] }): BookWhere {
  const and: BookWhere[] = [];
  if (q.q) {
    and.push({
      OR: [
        { title: { contains: q.q, mode: "insensitive" } },
        { author: { contains: q.q, mode: "insensitive" } },
        { copies: { some: { copyCode: { contains: q.q, mode: "insensitive" } } } },
      ],
    });
  }
  if (q.shelfId) and.push({ shelfId: q.shelfId });
  if (q.status === "active") and.push({ isActive: true });
  if (q.status === "inactive") and.push({ isActive: false });
  if (q.availability === "available") and.push({ copies: { some: { status: "AVAILABLE" } } });
  return and.length ? { AND: and } : {};
}

interface BookRow {
  id: string;
  title: string;
  author: string | null;
  edition: string | null;
  publicationYear: number | null;
  shelfId: string | null;
  shelf: ShelfRef | null;
  isActive?: boolean;
  copies: { status: string; copyCode?: string }[];
}

export function toSummary(b: BookRow): BookSummary {
  return {
    id: b.id,
    isActive: b.isActive !== false,
    firstCopyCode: b.copies[0]?.copyCode ?? null,
    title: b.title,
    author: b.author,
    edition: b.edition,
    publicationYear: b.publicationYear,
    shelfId: b.shelfId,
    shelf: b.shelf ? { id: b.shelf.id, code: b.shelf.code, name: b.shelf.name } : null,
    counts: summarizeCopies(b.copies),
  };
}

const bookListSelect = {
  id: true,
  title: true,
  author: true,
  edition: true,
  publicationYear: true,
  shelfId: true,
  isActive: true,
  shelf: { select: { id: true, code: true, name: true } },
  copies: { select: { status: true, copyCode: true }, orderBy: { copyCode: "asc" } },
} as const;

export async function listBooks(query: BookQuery) {
  const where = buildBookWhere(query);
  const [rows, total] = await Promise.all([
    prisma.book.findMany({
      where,
      orderBy: [{ title: "asc" }, { id: "asc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: bookListSelect,
    }),
    prisma.book.count({ where }),
  ]);
  return { items: rows.map(toSummary), total, page: query.page, pageSize: query.pageSize };
}

/** Hitung statistik buku dari tabel eksemplar. */
export async function getBookStats(): Promise<BookStats> {
  const [titles, activeTitles, groups] = await Promise.all([
    prisma.book.count(),
    prisma.book.count({ where: { isActive: true } }),
    prisma.bookCopy.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const n = (s: string) => groups.find((g) => g.status === s)?._count._all ?? 0;
  const available = n("AVAILABLE");
  const borrowed = n("BORROWED");
  const damaged = n("DAMAGED");
  const lost = n("LOST");
  return { titles, activeTitles, copies: available + borrowed + damaged + lost, available, borrowed, damaged, lost };
}

/** Menonaktifkan/mengaktifkan judul. Data & eksemplar tidak dihapus agar histori peminjaman utuh. */
export async function setBookActive(id: string, active: boolean) {
  const book = await prisma.book.findUnique({ where: { id }, select: { id: true } });
  if (!book) throw new AppError(404, "Buku tidak ditemukan.");
  await prisma.book.update({ where: { id }, data: { isActive: active } });
  return { id, isActive: active };
}

export async function getBook(id: string) {
  const book = await prisma.book.findUnique({
    where: { id },
    include: {
      shelf: { select: { id: true, code: true, name: true } },
      copies: {
        orderBy: { copyCode: "asc" },
        include: { _count: { select: { loanDetails: true } } },
      },
    },
  });
  if (!book) throw new AppError(404, "Buku tidak ditemukan.");
  return {
    ...toSummary(book),
    copies: book.copies.map(({ _count, ...copy }) => ({
      ...copy,
      canDelete: copy.status !== "BORROWED" && _count.loanDetails === 0,
    })),
  };
}

async function assertShelfExists(shelfId: string | null) {
  if (!shelfId) return;
  const shelf = await prisma.shelf.findUnique({ where: { id: shelfId }, select: { id: true } });
  if (!shelf) throw new AppError(400, "Rak yang dipilih tidak ditemukan.");
}

export async function createBook(input: CreateBookInput) {
  await assertShelfExists(input.shelfId);
  return prisma.$transaction(async (tx) => {
    const book = await tx.book.create({
      data: {
        title: input.title,
        author: input.author,
        edition: input.edition,
        publicationYear: input.publicationYear,
        shelfId: input.shelfId,
        isActive: input.isActive,
      },
    });
    if (input.initialCopies > 0) {
      const existing = await tx.bookCopy.findMany({
        where: { copyCode: { startsWith: COPY_PREFIX } },
        select: { copyCode: true },
      });
      const codes = generateCopyCodes(existing.map((c) => c.copyCode), input.initialCopies);
      await tx.bookCopy.createMany({ data: codes.map((copyCode) => ({ bookId: book.id, copyCode })) });
    }
    return book;
  });
}

export async function updateBook(id: string, input: BookInput) {
  const [book] = await Promise.all([
    prisma.book.findUnique({ where: { id }, select: { id: true } }),
    assertShelfExists(input.shelfId),
  ]);
  if (!book) throw new AppError(404, "Buku tidak ditemukan.");
  return prisma.book.update({
    where: { id },
    data: {
      title: input.title,
      author: input.author,
      edition: input.edition,
      publicationYear: input.publicationYear,
      shelfId: input.shelfId,
    },
  });
}

/** Tolak hapus jika buku masih punya eksemplar agar histori tetap utuh. */
export async function deleteBook(id: string) {
  const [book, copyCount] = await Promise.all([
    prisma.book.findUnique({ where: { id }, select: { id: true } }),
    prisma.bookCopy.count({ where: { bookId: id } }),
  ]);
  if (!book) throw new AppError(404, "Buku tidak ditemukan.");
  if (copyCount > 0) {
    throw new AppError(409, `Buku tidak dapat dihapus karena memiliki ${copyCount} eksemplar. Data eksemplar dipertahankan untuk histori.`);
  }
  await prisma.book.delete({ where: { id } });
  return { deleted: true };
}

export async function listCopies(bookId: string) {
  const book = await prisma.book.findUnique({ where: { id: bookId }, select: { id: true } });
  if (!book) throw new AppError(404, "Buku tidak ditemukan.");
  return prisma.bookCopy.findMany({ where: { bookId }, orderBy: { copyCode: "asc" } });
}

export async function addCopies(bookId: string, input: AddCopiesInput) {
  if (input.copyCode) {
    const [book, dup] = await Promise.all([
      prisma.book.findUnique({ where: { id: bookId }, select: { id: true } }),
      prisma.bookCopy.findUnique({ where: { copyCode: input.copyCode }, select: { id: true } }),
    ]);
    if (!book) throw new AppError(404, "Buku tidak ditemukan.");
    if (dup) throw new AppError(409, `Kode eksemplar "${input.copyCode}" sudah dipakai.`);
    const created = await prisma.bookCopy.create({ data: { bookId, copyCode: input.copyCode } });
    return [created];
  }

  const book = await prisma.book.findUnique({ where: { id: bookId }, select: { id: true } });
  if (!book) throw new AppError(404, "Buku tidak ditemukan.");

  return prisma.$transaction(async (tx) => {
    const existing = await tx.bookCopy.findMany({
      where: { copyCode: { startsWith: COPY_PREFIX } },
      select: { copyCode: true },
    });
    const codes = generateCopyCodes(existing.map((c) => c.copyCode), input.count);
    await tx.bookCopy.createMany({ data: codes.map((copyCode) => ({ bookId, copyCode })) });
    return tx.bookCopy.findMany({ where: { copyCode: { in: codes } }, orderBy: { copyCode: "asc" } });
  });
}

/**
 * Koreksi status eksemplar oleh petugas (AVAILABLE / DAMAGED / LOST).
 * - BORROWED tidak bisa diatur manual: peminjaman/pengembalian adalah wewenang modul transaksi.
 * - Eksemplar yang sedang dipinjam tidak bisa diubah; selesaikan lewat pengembalian.
 */
export async function updateCopyStatus(copyId: string, status: ManualCopyStatus) {
  const copy = await prisma.bookCopy.findUnique({ where: { id: copyId } });
  if (!copy) throw new AppError(404, "Eksemplar tidak ditemukan.");
  if (copy.status === "BORROWED") {
    throw new AppError(409, "Eksemplar sedang dipinjam. Proses lewat menu Pengembalian terlebih dahulu.");
  }
  if (copy.status === status) return copy;
  return prisma.bookCopy.update({ where: { id: copyId }, data: { status } });
}

/**
 * Menghapus eksemplar fisik yang belum pernah terlibat transaksi peminjaman.
 * Eksemplar yang sedang dipinjam atau memiliki riwayat sirkulasi dipertahankan demi integritas data.
 */
export async function deleteBookCopy(copyId: string) {
  const copy = await prisma.bookCopy.findUnique({
    where: { id: copyId },
    select: {
      id: true,
      copyCode: true,
      status: true,
      _count: { select: { loanDetails: true } },
    },
  });
  if (!copy) throw new AppError(404, "Eksemplar tidak ditemukan.");
  if (copy.status === "BORROWED") {
    throw new AppError(409, "Eksemplar sedang dipinjam dan tidak dapat dihapus.");
  }
  if (copy._count.loanDetails > 0) {
    throw new AppError(
      409,
      `Eksemplar "${copy.copyCode}" memiliki riwayat peminjaman sehingga tidak dapat dihapus. Ubah statusnya menjadi Rusak atau Hilang.`,
    );
  }
  await prisma.bookCopy.delete({ where: { id: copyId } });
  return { deleted: true, copyCode: copy.copyCode };
}
