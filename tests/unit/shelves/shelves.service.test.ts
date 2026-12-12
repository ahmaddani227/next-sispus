import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  shelf: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
  book: { count: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));

import { AppError } from "@/lib/http/app-error";
import { createShelf, deleteShelf, listShelves, updateShelf } from "@/features/shelves/services/shelves.service";

beforeEach(() => vi.clearAllMocks());
const input = { code: "A1", name: "Umum", description: null };

describe("shelves.service", () => {
  it("listShelves memetakan jumlah buku", async () => {
    db.shelf.findMany.mockResolvedValue([{ id: "s1", code: "A1", name: "Umum", description: null, _count: { books: 4 } }]);
    expect(await listShelves()).toEqual([{ id: "s1", code: "A1", name: "Umum", description: null, bookCount: 4 }]);
  });
  it("createShelf menolak kode duplikat (409)", async () => {
    db.shelf.findUnique.mockResolvedValue({ id: "other" });
    await expect(createShelf(input)).rejects.toMatchObject({ status: 409 });
    expect(db.shelf.create).not.toHaveBeenCalled();
  });
  it("createShelf menyimpan bila kode unik", async () => {
    db.shelf.findUnique.mockResolvedValue(null);
    db.shelf.create.mockResolvedValue({ id: "s1" });
    await createShelf(input);
    expect(db.shelf.create).toHaveBeenCalledWith({ data: input });
  });
  it("updateShelf: 404 bila tidak ada, boleh memakai kode miliknya sendiri", async () => {
    db.shelf.findUnique.mockResolvedValueOnce(null);
    await expect(updateShelf("s1", input)).rejects.toBeInstanceOf(AppError);

    db.shelf.findUnique.mockResolvedValueOnce({ id: "s1" }).mockResolvedValueOnce({ id: "s1" });
    db.shelf.update.mockResolvedValue({ id: "s1" });
    await expect(updateShelf("s1", input)).resolves.toBeTruthy();
  });
  it("updateShelf menolak kode milik rak lain (409)", async () => {
    db.shelf.findUnique.mockResolvedValueOnce({ id: "s1" }).mockResolvedValueOnce({ id: "s2" });
    await expect(updateShelf("s1", input)).rejects.toMatchObject({ status: 409 });
  });
  it("deleteShelf melaporkan jumlah buku yang terdampak", async () => {
    db.shelf.findUnique.mockResolvedValue({ id: "s1" });
    db.book.count.mockResolvedValue(7);
    expect(await deleteShelf("s1")).toEqual({ deleted: true, affectedBooks: 7 });
  });
});
