import type { CopyCounts } from "../types/books.types";

/** Stok tidak disimpan manual (PRD 8.2) — selalu dihitung dari status eksemplar. */
export function summarizeCopies(copies: { status: string }[]): CopyCounts {
  const c: CopyCounts = { total: copies.length, available: 0, borrowed: 0, damaged: 0, lost: 0 };
  for (const { status } of copies) {
    if (status === "AVAILABLE") c.available++;
    else if (status === "BORROWED") c.borrowed++;
    else if (status === "DAMAGED") c.damaged++;
    else if (status === "LOST") c.lost++;
  }
  return c;
}
