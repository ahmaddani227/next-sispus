import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const m: Record<string, any> = {
    book: { findMany: vi.fn(), createMany: vi.fn() },
    bookCopy: { findMany: vi.fn(), createMany: vi.fn() },
    shelf: { findMany: vi.fn() },
  };
  m.$transaction = vi.fn((cb: (tx: unknown) => unknown) => cb(m));
  return m;
});
vi.mock("@/lib/prisma", () => ({ prisma: db }));

import { AppError } from "@/lib/http/app-error";
import { commitImport, previewImport } from "@/features/books/services/import.service";

const rows = [
  { No: 1, Judul: "Akidah", Pengarang: "A", Penerbit: "X", Tahun: "2020", "No Buku": "001" },
  { No: 2, Judul: "Akidah", Pengarang: "A", Penerbit: "X", Tahun: "2020", "No Buku": "002" },
  { No: 3, Judul: "Fikih (Tiga Buku)", Pengarang: "B", Penerbit: "Y", Tahun: "2018", "No Buku": "003" },
  { No: 4, Judul: "", Pengarang: "C", Penerbit: "Z", Tahun: "2019", "No Buku": "004" },
  { No: 5, Judul: "Sudah Ada", Pengarang: "D", Penerbit: "Z", Tahun: "2019", "No Buku": "009" },
];

beforeEach(() => {
  vi.clearAllMocks();
  db.$transaction.mockImplementation((cb: (tx: unknown) => unknown) => cb(db));
  db.bookCopy.findMany.mockImplementation(async (args: { where: { copyCode: { in?: string[]; startsWith?: string } } }) =>
    args.where.copyCode.in ? [{ copyCode: "009" }] : [],
  );
  db.shelf.findMany.mockResolvedValue([]);
  db.book.findMany.mockResolvedValue([]);
});

describe("previewImport", () => {
  it("menghitung valid/peringatan/error dan TIDAK menyimpan apa pun", async () => {
    const p = await previewImport(rows);
    expect(p.summary).toMatchObject({ totalRows: 5, valid: 2, warning: 1, error: 2, importable: 3, distinctBooks: 2 });
    expect(p.fileWarnings.some((w) => w.includes("Penerbit"))).toBe(true);
    expect(db.book.createMany).not.toHaveBeenCalled();
    expect(db.bookCopy.createMany).not.toHaveBeenCalled();
  });
  it("kode yang sudah ada di database ditandai ERROR", async () => {
    const p = await previewImport(rows);
    expect(p.rows[4].status).toBe("ERROR");
  });
  it("422 bila kolom Judul tidak ada", async () => {
    await expect(previewImport([{ Pengarang: "X" }])).rejects.toBeInstanceOf(AppError);
  });
});

describe("commitImport", () => {
  it("hanya menyimpan baris valid; judul sama digabung; baris error dilewati", async () => {
    const res = await commitImport(rows);
    expect(res).toMatchObject({ createdBooks: 2, matchedBooks: 0, createdCopies: 3, skippedRows: 2 });
    const books = db.book.createMany.mock.calls[0][0].data;
    expect(books.map((b: { title: string }) => b.title).sort()).toEqual(["Akidah", "Fikih"]);
    const codes = db.bookCopy.createMany.mock.calls[0][0].data.map((c: { copyCode: string }) => c.copyCode).sort();
    expect(codes).toEqual(["001", "002", "003"]);
  });
  it("menambahkan eksemplar ke buku yang sudah ada alih-alih membuat buku ganda", async () => {
    db.book.findMany.mockResolvedValue([{ id: "existing-1", title: "AKIDAH", author: "a", publicationYear: 2020 }]);
    const res = await commitImport(rows.slice(0, 2));
    expect(res).toMatchObject({ createdBooks: 0, matchedBooks: 1, createdCopies: 2 });
    expect(db.bookCopy.createMany.mock.calls[0][0].data[0].bookId).toBe("existing-1");
  });
  it("membuat kode otomatis untuk baris tanpa No Buku", async () => {
    db.bookCopy.findMany.mockResolvedValue([]);
    await commitImport([{ Judul: "Tanpa Kode", "No Buku": "" }, { Judul: "Tanpa Kode Lagi", "No Buku": "" }]);
    const codes = db.bookCopy.createMany.mock.calls[0][0].data.map((c: { copyCode: string }) => c.copyCode);
    expect(codes).toEqual(["COPY-001", "COPY-002"]);
  });
  it("422 dan tidak menyimpan bila semua baris error", async () => {
    await expect(commitImport([{ Judul: "", "No Buku": "1" }])).rejects.toBeInstanceOf(AppError);
    expect(db.$transaction).not.toHaveBeenCalled();
  });
});
