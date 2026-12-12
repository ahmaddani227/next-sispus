import { describe, expect, it } from "vitest";
import { formatCopyCode, generateCopyCodes, parseCopySeq } from "@/features/books/utils/copy-code";
import { summarizeCopies } from "@/features/books/utils/stock";

describe("copy-code", () => {
  it("format dengan padding 3 digit", () => {
    expect(formatCopyCode(1)).toBe("COPY-001");
    expect(formatCopyCode(1234)).toBe("COPY-1234");
  });
  it("parseCopySeq hanya mengenali pola COPY-<angka>", () => {
    expect(parseCopySeq("COPY-007")).toBe(7);
    expect(parseCopySeq("001")).toBeNull();
    expect(parseCopySeq("COPY-ABC")).toBeNull();
  });
  it("generate dimulai dari 001 bila belum ada", () => {
    expect(generateCopyCodes([], 3)).toEqual(["COPY-001", "COPY-002", "COPY-003"]);
  });
  it("generate melanjutkan dari nomor terbesar dan mengabaikan kode lama", () => {
    expect(generateCopyCodes(["COPY-005", "COPY-002", "001", "XYZ"], 2)).toEqual(["COPY-006", "COPY-007"]);
  });
});

describe("summarizeCopies", () => {
  it("menghitung stok per status dari data eksemplar", () => {
    const c = summarizeCopies([
      { status: "AVAILABLE" }, { status: "AVAILABLE" }, { status: "BORROWED" }, { status: "DAMAGED" }, { status: "LOST" },
    ]);
    expect(c).toEqual({ total: 5, available: 2, borrowed: 1, damaged: 1, lost: 1 });
  });
  it("buku tanpa eksemplar bernilai nol", () => {
    expect(summarizeCopies([])).toEqual({ total: 0, available: 0, borrowed: 0, damaged: 0, lost: 0 });
  });
});
