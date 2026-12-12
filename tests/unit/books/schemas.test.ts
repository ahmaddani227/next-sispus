import { describe, expect, it } from "vitest";
import { addCopiesSchema, bookInputSchema, copyStatusSchema, createBookSchema, parseBookQuery } from "@/features/books/schemas/books.schema";
import { shelfInputSchema } from "@/features/shelves/schemas/shelves.schema";

describe("bookInputSchema", () => {
  it("menerima data minimal dan menormalkan field kosong menjadi null", () => {
    const r = bookInputSchema.parse({ title: "  Buku A  ", author: "", publicationYear: undefined });
    expect(r).toEqual({ title: "Buku A", author: null, edition: null, publicationYear: null, shelfId: null });
  });
  it("menolak judul kosong dan tahun di luar 1000–9999", () => {
    expect(bookInputSchema.safeParse({ title: "" }).success).toBe(false);
    expect(bookInputSchema.safeParse({ title: "A", publicationYear: 999 }).success).toBe(false);
    expect(bookInputSchema.safeParse({ title: "A", publicationYear: 10000 }).success).toBe(false);
    expect(bookInputSchema.safeParse({ title: "A", publicationYear: 2015.5 }).success).toBe(false);
  });
  it("menolak shelfId yang bukan UUID", () => {
    expect(bookInputSchema.safeParse({ title: "A", shelfId: "abc" }).success).toBe(false);
  });
});

describe("createBookSchema", () => {
  it("initialCopies default 0 dan dibatasi 0–100", () => {
    expect(createBookSchema.parse({ title: "A" }).initialCopies).toBe(0);
    expect(createBookSchema.safeParse({ title: "A", initialCopies: 101 }).success).toBe(false);
    expect(createBookSchema.safeParse({ title: "A", initialCopies: -1 }).success).toBe(false);
  });
});

describe("addCopiesSchema & copyStatusSchema", () => {
  it("count default 1, copyCode opsional", () => {
    expect(addCopiesSchema.parse({})).toEqual({ count: 1, copyCode: null });
    expect(addCopiesSchema.parse({ copyCode: " 001 " }).copyCode).toBe("001");
  });
  it("status manual tidak boleh BORROWED", () => {
    expect(copyStatusSchema.safeParse({ status: "BORROWED" }).success).toBe(false);
    expect(copyStatusSchema.safeParse({ status: "LOST" }).success).toBe(true);
  });
});

describe("parseBookQuery", () => {
  it("memberi default dan mengonversi angka", () => {
    const q = parseBookQuery(new URLSearchParams("q=fikih&page=2"));
    expect(q).toMatchObject({ q: "fikih", page: 2, pageSize: 20, availability: "all" });
  });
  it("default pageSize bisa diganti (katalog = 12)", () => {
    expect(parseBookQuery(new URLSearchParams(), { pageSize: 12 }).pageSize).toBe(12);
  });
  it("menolak page bukan angka dan pageSize > 100", () => {
    expect(() => parseBookQuery(new URLSearchParams("page=abc"))).toThrow();
    expect(() => parseBookQuery(new URLSearchParams("pageSize=500"))).toThrow();
  });
});

describe("shelfInputSchema", () => {
  it("kode rak dijadikan huruf besar", () => {
    expect(shelfInputSchema.parse({ code: " a1 ", name: "Umum" })).toEqual({ code: "A1", name: "Umum", description: null });
  });
  it("kode dan nama wajib", () => {
    expect(shelfInputSchema.safeParse({ code: "", name: "X" }).success).toBe(false);
    expect(shelfInputSchema.safeParse({ code: "A", name: "" }).success).toBe(false);
  });
});
