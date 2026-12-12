import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/app-error";
import type { ShelfInput } from "../schemas/shelves.schema";

export interface ShelfItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  bookCount: number;
}

export async function listShelves(): Promise<ShelfItem[]> {
  const rows = await prisma.shelf.findMany({
    orderBy: { code: "asc" },
    select: {
      id: true,
      code: true,
      name: true,
      description: true,
      _count: { select: { books: true } },
    },
  });
  return rows.map((s) => ({
    id: s.id,
    code: s.code,
    name: s.name,
    description: s.description,
    bookCount: s._count.books,
  }));
}

export async function createShelf(input: ShelfInput) {
  const dup = await prisma.shelf.findUnique({ where: { code: input.code }, select: { id: true } });
  if (dup) throw new AppError(409, `Kode rak "${input.code}" sudah dipakai.`);
  return prisma.shelf.create({ data: input });
}

export async function updateShelf(id: string, input: ShelfInput) {
  const current = await prisma.shelf.findUnique({ where: { id }, select: { id: true } });
  if (!current) throw new AppError(404, "Rak tidak ditemukan.");
  const dup = await prisma.shelf.findUnique({ where: { code: input.code }, select: { id: true } });
  if (dup && dup.id !== id) throw new AppError(409, `Kode rak "${input.code}" sudah dipakai.`);
  return prisma.shelf.update({ where: { id }, data: input });
}

/** Menghapus rak tidak menghapus buku: shelf_id pada buku menjadi NULL (ON DELETE SET NULL). */
export async function deleteShelf(id: string) {
  const [current, affectedBooks] = await Promise.all([
    prisma.shelf.findUnique({ where: { id }, select: { id: true } }),
    prisma.book.count({ where: { shelfId: id } }),
  ]);
  if (!current) throw new AppError(404, "Rak tidak ditemukan.");
  await prisma.shelf.delete({ where: { id } });
  return { deleted: true, affectedBooks };
}
