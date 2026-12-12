import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const m: Record<string, any> = {
    book: { findMany: vi.fn(), findUnique: vi.fn(), count: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    bookCopy: { groupBy: vi.fn(), findMany: vi.fn(), findUnique: vi.fn(), count: vi.fn(), create: vi.fn(), createMany: vi.fn(), update: vi.fn() },
    shelf: { findUnique: vi.fn() },
  };
  m.$transaction = vi.fn((cb: (tx: unknown) => unknown) => cb(m));
  return m;
});
vi.mock("@/lib/prisma", () => ({ prisma: db }));

import { AppError } from "@/lib/http/app-error";
import {
  addCopies,
  buildBookWhere,
  createBook,
  deleteBook,
  getBookStats,
  listBooks,
  setBookActive,
  updateCopyStatus,
} from "@/features/books/services/books.service";

beforeEach(() => {
  vi.clearAllMocks();
  db.$transaction.mockImplementation((cb: (tx: unknown) => unknown) => cb(db));
});

const rejectsWith = async (p: Promise<unknown>, status: number) => {
  const err = await p.then(() => null, (e) => e);
  expect(err).toBeInstanceOf(AppError);
  expect((err as AppError).status).toBe(status);
};

describe("buildBookWhere", () => {
  it("kosong bila tanpa filter", () => {
    expect(buildBookWhere({ availability: "all" })).toEqual({});
  });
  it("mencari judul ATAU pengarang (tidak peka huruf besar/kecil)", () => {
    const w = buildBookWhere({ q: "fikih", availability: "all" }) as { AND: unknown[] };
    expect(JSON.stringify(w)).toContain('"mode":"insensitive"');
    expect(JSON.stringify(w)).toContain('"author"');
  });
  it("filter tersedia memakai relasi copies.some", () => {
    expect(JSON.stringify(buildBookWhere({ availability: "available" }))).toContain('"AVAILABLE"');
  });
});

describe("listBooks", () => {
  it("menghitung stok dari status eksemplar dan memberi paginasi", async () => {
    db.book.findMany.mockResolvedValue([
      {
        id: "b1", title: "A", author: null, edition: null, publicationYear: 2015, shelfId: null, shelf: null,
        copies: [{ status: "AVAILABLE" }, { status: "BORROWED" }, { status: "LOST" }],
      },
    ]);
    db.book.count.mockResolvedValue(41);
    const res = await listBooks({ page: 3, pageSize: 20, availability: "all", status: "all" });
    expect(res.total).toBe(41);
    expect(res.items[0].counts).toEqual({ total: 3, available: 1, borrowed: 1, damaged: 0, lost: 1 });
    expect(db.book.findMany.mock.calls[0][0]).toMatchObject({ skip: 40, take: 20 });
  });
});

describe("createBook", () => {
  const input = { title: "A", author: null, edition: null, publicationYear: null, shelfId: null, initialCopies: 2, isActive: true };
  it("membuat buku dan eksemplar awal dengan kode lanjutan", async () => {
    db.book.create.mockResolvedValue({ id: "b1" });
    db.bookCopy.findMany.mockResolvedValue([{ copyCode: "COPY-004" }]);
    await createBook(input);
    expect(db.bookCopy.createMany).toHaveBeenCalledWith({
      data: [{ bookId: "b1", copyCode: "COPY-005" }, { bookId: "b1", copyCode: "COPY-006" }],
    });
  });
  it("tidak membuat eksemplar bila initialCopies = 0", async () => {
    db.book.create.mockResolvedValue({ id: "b1" });
    await createBook({ ...input, initialCopies: 0 });
    expect(db.bookCopy.createMany).not.toHaveBeenCalled();
  });
  it("menyimpan sebagai draf (isActive=false) bila diminta", async () => {
    db.book.create.mockResolvedValue({ id: "b1" });
    await createBook({ ...input, initialCopies: 0, isActive: false });
    expect(db.book.create.mock.calls[0][0].data.isActive).toBe(false);
  });
  it("menolak rak yang tidak ada (400)", async () => {
    db.shelf.findUnique.mockResolvedValue(null);
    await rejectsWith(createBook({ ...input, shelfId: "11111111-1111-4111-8111-111111111111" }), 400);
    expect(db.book.create).not.toHaveBeenCalled();
  });
});

describe("deleteBook", () => {
  it("404 bila buku tidak ada", async () => {
    db.book.findUnique.mockResolvedValue(null);
    await rejectsWith(deleteBook("x"), 404);
  });
  it("409 bila masih punya eksemplar (histori dijaga)", async () => {
    db.book.findUnique.mockResolvedValue({ id: "b1" });
    db.bookCopy.count.mockResolvedValue(3);
    await rejectsWith(deleteBook("b1"), 409);
    expect(db.book.delete).not.toHaveBeenCalled();
  });
  it("berhasil bila tanpa eksemplar", async () => {
    db.book.findUnique.mockResolvedValue({ id: "b1" });
    db.bookCopy.count.mockResolvedValue(0);
    await expect(deleteBook("b1")).resolves.toEqual({ deleted: true });
  });
});

describe("addCopies", () => {
  it("409 bila kode manual sudah dipakai", async () => {
    db.book.findUnique.mockResolvedValue({ id: "b1" });
    db.bookCopy.findUnique.mockResolvedValue({ id: "c1" });
    await rejectsWith(addCopies("b1", { count: 1, copyCode: "001" }), 409);
  });
  it("membuat satu eksemplar dengan kode manual", async () => {
    db.book.findUnique.mockResolvedValue({ id: "b1" });
    db.bookCopy.findUnique.mockResolvedValue(null);
    db.bookCopy.create.mockResolvedValue({ id: "c1", copyCode: "001" });
    const res = await addCopies("b1", { count: 1, copyCode: "001" });
    expect(res).toHaveLength(1);
  });
  it("404 bila buku tidak ada", async () => {
    db.book.findUnique.mockResolvedValue(null);
    await rejectsWith(addCopies("zz", { count: 1, copyCode: null }), 404);
  });
});

describe("updateCopyStatus", () => {
  it("404 bila eksemplar tidak ada", async () => {
    db.bookCopy.findUnique.mockResolvedValue(null);
    await rejectsWith(updateCopyStatus("c", "LOST"), 404);
  });
  it("409 bila eksemplar sedang dipinjam", async () => {
    db.bookCopy.findUnique.mockResolvedValue({ id: "c", status: "BORROWED" });
    await rejectsWith(updateCopyStatus("c", "DAMAGED"), 409);
    expect(db.bookCopy.update).not.toHaveBeenCalled();
  });
  it("mengubah AVAILABLE → DAMAGED", async () => {
    db.bookCopy.findUnique.mockResolvedValue({ id: "c", status: "AVAILABLE" });
    db.bookCopy.update.mockResolvedValue({ id: "c", status: "DAMAGED" });
    await updateCopyStatus("c", "DAMAGED");
    expect(db.bookCopy.update).toHaveBeenCalledWith({ where: { id: "c" }, data: { status: "DAMAGED" } });
  });
  it("tidak menulis ulang bila status sama", async () => {
    db.bookCopy.findUnique.mockResolvedValue({ id: "c", status: "LOST" });
    await updateCopyStatus("c", "LOST");
    expect(db.bookCopy.update).not.toHaveBeenCalled();
  });
});

describe("getBookStats", () => {
  it("menghitung total eksemplar dari grup status", async () => {
    db.book.count.mockResolvedValueOnce(10).mockResolvedValueOnce(8);
    db.bookCopy.groupBy.mockResolvedValue([
      { status: "AVAILABLE", _count: { _all: 20 } },
      { status: "BORROWED", _count: { _all: 5 } },
      { status: "LOST", _count: { _all: 1 } },
    ]);
    expect(await getBookStats()).toEqual({
      titles: 10, activeTitles: 8, copies: 26, available: 20, borrowed: 5, damaged: 0, lost: 1,
    });
  });
});

describe("setBookActive", () => {
  it("menonaktifkan buku tanpa menghapus data", async () => {
    db.book.findUnique.mockResolvedValue({ id: "b1" });
    expect(await setBookActive("b1", false)).toEqual({ id: "b1", isActive: false });
    expect(db.book.update).toHaveBeenCalledWith({ where: { id: "b1" }, data: { isActive: false } });
    expect(db.book.delete).not.toHaveBeenCalled();
  });
  it("404 bila buku tidak ada", async () => {
    db.book.findUnique.mockResolvedValue(null);
    await rejectsWith(setBookActive("x", true), 404);
  });
});
