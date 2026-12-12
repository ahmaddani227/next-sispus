import { describe, expect, it } from "vitest";
import {
  analyzeImportRows,
  applyDbChecks,
  bookKey,
  cleanTitle,
  detectColumns,
  groupRowsIntoBooks,
  summarize,
} from "@/features/books/utils/import-parser";

const row = (o: Record<string, unknown>) => ({ No: 1, Judul: "Buku A", Pengarang: "Budi", Tahun: "2015", "No Buku": "001", ...o });

describe("detectColumns", () => {
  it("mengenali kolom data lama dan mengabaikan Penerbit & No", () => {
    const c = detectColumns(["No", "Judul", "Pengarang", "Penerbit", "Tahun", "No Buku"]);
    expect(c.mapping).toEqual({ title: "Judul", author: "Pengarang", publicationYear: "Tahun", copyCode: "No Buku" });
    expect(c.ignored).toEqual(["No", "Penerbit"]);
    expect(c.missingRequired).toEqual([]);
  });
  it("tidak peka huruf besar/kecil dan tanda baca", () => {
    const c = detectColumns(["JUDUL BUKU", "no_buku", "Tahun Terbit"]);
    expect(c.mapping.title).toBe("JUDUL BUKU");
    expect(c.mapping.copyCode).toBe("no_buku");
    expect(c.mapping.publicationYear).toBe("Tahun Terbit");
  });
  it("melaporkan kolom Judul yang hilang", () => {
    expect(detectColumns(["Pengarang"]).missingRequired).toEqual(["Judul"]);
  });
});

describe("cleanTitle", () => {
  it("menghapus keterangan (Tiga Buku) dan (Dua Buku)", () => {
    expect(cleanTitle("Fikih Ibadah (Tiga Buku)")).toEqual({ title: "Fikih Ibadah", note: "(Tiga Buku)" });
    expect(cleanTitle("Kisah Nabi (dua buku)").title).toBe("Kisah Nabi");
    expect(cleanTitle("Seri IPA (3 Buku)").title).toBe("Seri IPA");
  });
  it("tidak mengubah judul biasa atau tanda kurung lain", () => {
    expect(cleanTitle("Matematika (Edisi Revisi)")).toEqual({ title: "Matematika (Edisi Revisi)", note: null });
    expect(cleanTitle("Judul Biasa").note).toBeNull();
  });
});

describe("analyzeImportRows", () => {
  it("baris sempurna berstatus VALID", () => {
    const a = analyzeImportRows([row({})]);
    expect(a.rows).toHaveLength(1);
    expect(a.rows[0]).toMatchObject({ rowNumber: 2, title: "Buku A", author: "Budi", publicationYear: 2015, copyCode: "001", status: "VALID" });
  });
  it("memberi WARNING saat judul memuat (Tiga Buku)", () => {
    const [r] = analyzeImportRows([row({ Judul: "Fikih (Tiga Buku)" })]).rows;
    expect(r.title).toBe("Fikih");
    expect(r.status).toBe("WARNING");
    expect(r.messages[0].text).toContain("(Tiga Buku)");
  });
  it("ERROR bila judul kosong atau tahun tidak valid", () => {
    const rows = analyzeImportRows([row({ Judul: "" }), row({ Tahun: "abcd", "No Buku": "002" }), row({ Tahun: "999", "No Buku": "003" })]).rows;
    expect(rows.map((r) => r.status)).toEqual(["ERROR", "ERROR", "ERROR"]);
  });
  it("tahun kosong diperbolehkan (null)", () => {
    const [r] = analyzeImportRows([row({ Tahun: "" })]).rows;
    expect(r.publicationYear).toBeNull();
    expect(r.status).toBe("VALID");
  });
  it("No Buku kosong → WARNING dan kode null (dibuat otomatis)", () => {
    const [r] = analyzeImportRows([row({ "No Buku": "" })]).rows;
    expect(r.copyCode).toBeNull();
    expect(r.status).toBe("WARNING");
  });
  it("No Buku duplikat di dalam file → ERROR pada kemunculan berikutnya", () => {
    const rows = analyzeImportRows([row({}), row({ Judul: "Buku B" })]).rows;
    expect(rows[0].status).toBe("VALID");
    expect(rows[1].status).toBe("ERROR");
    expect(rows[1].messages[0].text).toContain("baris 2");
  });
  it("melewati baris kosong tetapi nomor baris tetap sesuai file", () => {
    const a = analyzeImportRows([row({}), { No: "", Judul: "", Pengarang: "", Tahun: "", "No Buku": "" }, row({ "No Buku": "003" })]);
    expect(a.rows.map((r) => r.rowNumber)).toEqual([2, 4]);
  });
  it("kolom Judul tidak ada → fileError", () => {
    const a = analyzeImportRows([{ Pengarang: "X" }]);
    expect(a.fileError).toContain("Judul");
  });
  it("memberi peringatan file saat Penerbit ada dan kolom No Buku tidak ada", () => {
    const a = analyzeImportRows([{ Judul: "A", Penerbit: "P" }]);
    expect(a.fileWarnings.some((w) => w.includes("Penerbit"))).toBe(true);
    expect(a.fileWarnings.some((w) => w.includes("No Buku"))).toBe(true);
    expect(a.rows[0].status).toBe("VALID");
  });
});

describe("applyDbChecks", () => {
  const base = analyzeImportRows([row({}), row({ "No Buku": "002", Rak: "a1" }), row({ "No Buku": "003", Rak: "ZZ" })]).rows;
  it("ERROR bila kode sudah ada di database", () => {
    const out = applyDbChecks(base, { existingCodes: new Set(["001"]), shelvesByCode: new Map() });
    expect(out[0].status).toBe("ERROR");
  });
  it("menetapkan shelfId bila rak ditemukan (tidak peka huruf besar) dan WARNING bila tidak", () => {
    const out = applyDbChecks(base, { existingCodes: new Set(), shelvesByCode: new Map([["A1", "shelf-1"]]) });
    expect(out[1].shelfId).toBe("shelf-1");
    expect(out[1].status).toBe("VALID");
    expect(out[2].shelfId).toBeNull();
    expect(out[2].status).toBe("WARNING");
  });
});

describe("groupRowsIntoBooks & summarize", () => {
  it("menggabungkan judul yang sama menjadi satu buku dengan banyak eksemplar", () => {
    const rows = analyzeImportRows([
      row({ Judul: "Akidah", "No Buku": "010" }),
      row({ Judul: "akidah  ", "No Buku": "011" }),
      row({ Judul: "Fikih", "No Buku": "012" }),
      row({ Judul: "", "No Buku": "013" }),
    ]).rows;
    const groups = groupRowsIntoBooks(rows);
    expect(groups).toHaveLength(2);
    expect(groups[0].copyCodes).toEqual(["010", "011"]);
    const s = summarize(rows);
    expect(s).toMatchObject({ totalRows: 4, valid: 3, error: 1, importable: 3, distinctBooks: 2 });
  });
  it("bookKey membedakan tahun dan pengarang", () => {
    expect(bookKey("A", "B", 2000)).not.toBe(bookKey("A", "B", 2001));
    expect(bookKey(" A ", null, null)).toBe(bookKey("a", "", null));
  });
});
