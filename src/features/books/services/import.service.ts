import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/app-error";
import type { ImportPreview, ImportResult } from "../types/books.types";
import {
  analyzeImportRows,
  applyDbChecks,
  bookKey,
  groupRowsIntoBooks,
  summarize,
  type RawImportRow,
} from "../utils/import-parser";
import { COPY_PREFIX, generateCopyCodes } from "../utils/copy-code";

const CHUNK = 1000;
function chunk<T>(arr: T[], size = CHUNK): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/** Validasi lengkap (format + database). Dipakai oleh preview DAN commit agar hasilnya identik. */
export async function buildImportPlan(raw: RawImportRow[]) {
  const analysis = analyzeImportRows(raw);
  if (analysis.fileError) throw new AppError(422, analysis.fileError);

  const codes = analysis.rows.map((r) => r.copyCode).filter((c): c is string => !!c);
  const [existing, shelves] = await Promise.all([
    codes.length
      ? prisma.bookCopy.findMany({ where: { copyCode: { in: codes } }, select: { copyCode: true } })
      : Promise.resolve([]),
    prisma.shelf.findMany({ select: { id: true, code: true } }),
  ]);

  const rows = applyDbChecks(analysis.rows, {
    existingCodes: new Set(existing.map((e) => e.copyCode)),
    shelvesByCode: new Map(shelves.map((s) => [s.code.toUpperCase(), s.id])),
  });

  const columns = {
    mapping: analysis.columns.mapping,
    ignored: analysis.columns.ignored,
    unknown: analysis.columns.unknown,
  };
  return { columns, fileWarnings: analysis.fileWarnings, rows };
}

export async function previewImport(raw: RawImportRow[]): Promise<ImportPreview> {
  const plan = await buildImportPlan(raw);
  return { ...plan, summary: summarize(plan.rows) };
}

export async function commitImport(raw: RawImportRow[]): Promise<ImportResult> {
  const plan = await buildImportPlan(raw); // validasi ulang di server — jangan percaya preview klien
  const groups = groupRowsIntoBooks(plan.rows);
  const importableCount = plan.rows.filter((r) => r.status !== "ERROR").length;
  if (importableCount === 0) throw new AppError(422, "Tidak ada baris valid untuk diimpor. Perbaiki error pada file lalu coba lagi.");

  const skipped = plan.rows
    .filter((r) => r.status === "ERROR")
    .map((r) => ({
      rowNumber: r.rowNumber,
      reason: r.messages.filter((m) => m.level === "error").map((m) => m.text).join(" "),
    }));

  const needed = groups.reduce((n, g) => n + g.copyCodes.filter((c) => c === null).length, 0);

  // Judul yang sudah ada di database → eksemplar ditambahkan ke buku tersebut (tidak membuat buku ganda).
  // Ambil kode otomatis secara paralel hanya jika memang ada baris tanpa No Buku.
  const [existingBooks, existingAuto] = await Promise.all([
    prisma.book.findMany({
      select: { id: true, title: true, author: true, publicationYear: true },
    }),
    needed > 0
      ? prisma.bookCopy.findMany({
          where: { copyCode: { startsWith: COPY_PREFIX } },
          select: { copyCode: true },
        })
      : Promise.resolve([]),
  ]);

  const bookIdByKey = new Map<string, string>();
  for (const b of existingBooks) {
    const k = bookKey(b.title, b.author, b.publicationYear);
    if (!bookIdByKey.has(k)) bookIdByKey.set(k, b.id);
  }

  const usedCodes =
    needed > 0
      ? [
          ...existingAuto.map((c) => c.copyCode),
          ...groups.flatMap((g) => g.copyCodes.filter((c): c is string => !!c)),
        ]
      : [];
  const autoCodes = needed > 0 ? generateCopyCodes(usedCodes, needed) : [];
  let autoIdx = 0;

  const newBooks: {
    id: string;
    title: string;
    author: string | null;
    edition: string | null;
    publicationYear: number | null;
    shelfId: string | null;
  }[] = [];
  const copies: { bookId: string; copyCode: string }[] = [];
  let matchedBooks = 0;

  for (const g of groups) {
    let bookId = bookIdByKey.get(g.key);
    if (bookId) matchedBooks++;
    else {
      bookId = randomUUID();
      bookIdByKey.set(g.key, bookId);
      newBooks.push({
        id: bookId,
        title: g.title,
        author: g.author,
        edition: g.edition,
        publicationYear: g.publicationYear,
        shelfId: g.shelfId,
      });
    }
    for (const code of g.copyCodes) copies.push({ bookId, copyCode: code ?? autoCodes[autoIdx++] });
  }

  await prisma.$transaction(
    async (tx) => {
      for (const part of chunk(newBooks)) await tx.book.createMany({ data: part });
      for (const part of chunk(copies)) await tx.bookCopy.createMany({ data: part });
    },
    { timeout: 120_000, maxWait: 10_000 },
  );

  return {
    createdBooks: newBooks.length,
    matchedBooks,
    createdCopies: copies.length,
    skippedRows: skipped.length,
    skipped: skipped.slice(0, 100),
  };
}
