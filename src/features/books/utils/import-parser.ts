/**
 * Logika murni (tanpa database/React) untuk import data buku lama — PRD bagian 9.
 * Dipakai server untuk preview & commit, sehingga mudah diuji.
 */
import type { ImportColumns, ImportMessage, ImportRow, ImportSummary } from "../types/books.types";

export type RawImportRow = Record<string, unknown>;
type Field = "title" | "author" | "publicationYear" | "copyCode" | "edition" | "shelfCode";

/** Alias nama kolom (sudah dinormalisasi: huruf kecil, tanpa spasi/simbol). */
const ALIASES: Record<Field, string[]> = {
  title: ["judul", "judulbuku", "title"],
  author: ["pengarang", "penulis", "author"],
  publicationYear: ["tahun", "tahunterbit", "year", "publicationyear"],
  copyCode: ["nobuku", "nomorbuku", "kodebuku", "kodeeksemplar", "copycode", "kode"],
  edition: ["edisi", "edition"],
  shelfCode: ["rak", "koderak", "shelf", "shelfcode"],
};
/** Kolom yang sengaja diabaikan (PRD: penerbit tidak dimigrasikan; "No" hanya nomor urut). */
const IGNORED = ["no", "nomor", "nourut", "penerbit", "publisher"];

export const normalizeHeader = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, "");

export interface ColumnDetection extends ImportColumns {
  missingRequired: string[];
}

export function detectColumns(headers: string[]): ColumnDetection {
  const mapping: Record<string, string> = {};
  const ignored: string[] = [];
  const unknown: string[] = [];
  for (const header of headers) {
    const norm = normalizeHeader(header);
    if (!norm) continue;
    const field = (Object.keys(ALIASES) as Field[]).find((f) => ALIASES[f].includes(norm));
    if (field) {
      if (!mapping[field]) mapping[field] = header;
      else unknown.push(header);
    } else if (IGNORED.includes(norm)) ignored.push(header);
    else unknown.push(header);
  }
  return { mapping, ignored, unknown, missingRequired: mapping.title ? [] : ["Judul"] };
}

/** Ubah isi sel apa pun menjadi teks rapi (trim + rapatkan spasi). */
export function cellToString(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return "";
  return String(v).replace(/\s+/g, " ").trim();
}

/**
 * Pisahkan keterangan jumlah di akhir judul, mis. "Judul (Tiga Buku)" → judul bersih + catatan.
 * Hanya menangani pola "(<angka/kata> Buku)" di akhir judul.
 */
export function cleanTitle(raw: string): { title: string; note: string | null } {
  const m = /\s*\(\s*([0-9]+|[a-z]+)\s+buku\s*\)\s*$/i.exec(raw);
  if (!m) return { title: raw, note: null };
  return { title: raw.slice(0, m.index).trim(), note: m[0].trim() };
}

function statusOf(messages: ImportMessage[]): ImportRow["status"] {
  if (messages.some((m) => m.level === "error")) return "ERROR";
  if (messages.length > 0) return "WARNING";
  return "VALID";
}

export function summarize(rows: ImportRow[]): ImportSummary {
  const s: ImportSummary = { totalRows: rows.length, valid: 0, warning: 0, error: 0, importable: 0, distinctBooks: 0 };
  for (const r of rows) {
    if (r.status === "VALID") s.valid++;
    else if (r.status === "WARNING") s.warning++;
    else s.error++;
  }
  s.importable = s.valid + s.warning;
  s.distinctBooks = groupRowsIntoBooks(rows).length;
  return s;
}

export interface ImportAnalysis {
  columns: ColumnDetection;
  fileWarnings: string[];
  fileError: string | null;
  rows: ImportRow[];
}

/** Tahap 1: validasi format per baris (tanpa menyentuh database). */
export function analyzeImportRows(raw: RawImportRow[]): ImportAnalysis {
  const headers = Array.from(new Set(raw.flatMap((r) => Object.keys(r))));
  const columns = detectColumns(headers);
  const fileWarnings: string[] = [];

  if (columns.missingRequired.length) {
    return {
      columns,
      fileWarnings,
      fileError: `Kolom wajib tidak ditemukan: ${columns.missingRequired.join(", ")}. Pastikan baris pertama berisi nama kolom (No, Judul, Pengarang, Tahun, No Buku).`,
      rows: [],
    };
  }
  if (!columns.mapping.copyCode) {
    fileWarnings.push('Kolom "No Buku" tidak ditemukan: kode eksemplar akan dibuat otomatis (COPY-001, dst.).');
  }
  if (columns.ignored.some((h) => normalizeHeader(h) === "penerbit" || normalizeHeader(h) === "publisher")) {
    fileWarnings.push('Kolom "Penerbit" diabaikan (tidak disimpan ke sistem baru).');
  }
  if (columns.unknown.length) {
    fileWarnings.push(`Kolom tidak dikenali dan diabaikan: ${columns.unknown.join(", ")}.`);
  }

  const get = (row: RawImportRow, field: Field) => {
    const header = columns.mapping[field];
    return header ? cellToString(row[header]) : "";
  };

  const rows: ImportRow[] = [];
  const firstRowOfCode = new Map<string, number>();

  raw.forEach((r, idx) => {
    if (Object.values(r).every((v) => cellToString(v) === "")) return; // baris kosong dilewati

    const rowNumber = idx + 2; // baris 1 = header
    const messages: ImportMessage[] = [];
    const err = (text: string) => messages.push({ level: "error", text });
    const warn = (text: string) => messages.push({ level: "warning", text });

    // Judul
    const rawTitle = get(r, "title");
    const { title, note } = cleanTitle(rawTitle);
    if (!title) err("Judul wajib diisi.");
    else if (title.length > 500) err("Judul melebihi 500 karakter.");
    if (note) warn(`Keterangan "${note}" dihapus dari judul. Periksa apakah jumlah eksemplarnya sudah benar.`);

    // Pengarang & edisi
    const author = get(r, "author") || null;
    if (author && author.length > 255) err("Pengarang melebihi 255 karakter.");
    const edition = get(r, "edition") || null;
    if (edition && edition.length > 100) err("Edisi melebihi 100 karakter.");

    // Tahun
    let publicationYear: number | null = null;
    const yearText = get(r, "publicationYear");
    if (yearText) {
      const n = Number(yearText);
      if (Number.isInteger(n) && n >= 1000 && n <= 9999) publicationYear = n;
      else err(`Tahun "${yearText}" tidak valid (harus 4 digit, mis. 2015).`);
    }

    // Kode eksemplar (No Buku)
    let copyCode: string | null = get(r, "copyCode") || null;
    if (columns.mapping.copyCode && !copyCode) warn("No Buku kosong: kode eksemplar akan dibuat otomatis.");
    if (copyCode) {
      if (copyCode.length > 100) err("No Buku melebihi 100 karakter.");
      const first = firstRowOfCode.get(copyCode);
      if (first !== undefined) err(`No Buku "${copyCode}" duplikat dengan baris ${first}.`);
      else firstRowOfCode.set(copyCode, rowNumber);
    }
    if (copyCode === "") copyCode = null;

    rows.push({
      rowNumber,
      title,
      author,
      publicationYear,
      copyCode,
      edition,
      shelfCode: get(r, "shelfCode") || null,
      shelfId: null,
      messages,
      status: statusOf(messages),
    });
  });

  return { columns, fileWarnings, fileError: rows.length === 0 ? "File tidak berisi baris data yang bisa dibaca." : null, rows };
}

/** Tahap 2: cek terhadap data di database (kode eksemplar sudah ada, kode rak). */
export function applyDbChecks(
  rows: ImportRow[],
  ctx: { existingCodes: Set<string>; shelvesByCode: Map<string, string> },
): ImportRow[] {
  return rows.map((row) => {
    const messages = [...row.messages];
    let shelfId: string | null = null;

    if (row.copyCode && ctx.existingCodes.has(row.copyCode)) {
      messages.push({ level: "error", text: `No Buku "${row.copyCode}" sudah ada di database.` });
    }
    if (row.shelfCode) {
      const id = ctx.shelvesByCode.get(row.shelfCode.toUpperCase());
      if (id) shelfId = id;
      else messages.push({ level: "warning", text: `Rak "${row.shelfCode}" tidak ditemukan, rak dikosongkan.` });
    }
    return { ...row, shelfId, messages, status: statusOf(messages) };
  });
}

const norm = (s: string | null | undefined) => (s ?? "").toLowerCase().replace(/\s+/g, " ").trim();

/** Kunci identitas sebuah judul: judul + pengarang + tahun (tidak peka huruf besar/kecil). */
export function bookKey(title: string, author: string | null, year: number | null): string {
  return `${norm(title)}|${norm(author)}|${year ?? ""}`;
}

export interface BookGroup {
  key: string;
  title: string;
  author: string | null;
  publicationYear: number | null;
  edition: string | null;
  shelfId: string | null;
  /** null = kode belum ada, dibuatkan otomatis saat commit */
  copyCodes: (string | null)[];
}

/** Baris-baris dengan judul sama digabung menjadi satu Book dengan banyak eksemplar. Baris ERROR dilewati. */
export function groupRowsIntoBooks(rows: ImportRow[]): BookGroup[] {
  const groups = new Map<string, BookGroup>();
  for (const r of rows) {
    if (r.status === "ERROR") continue;
    const key = bookKey(r.title, r.author, r.publicationYear);
    let g = groups.get(key);
    if (!g) {
      g = {
        key,
        title: r.title,
        author: r.author,
        publicationYear: r.publicationYear,
        edition: r.edition,
        shelfId: r.shelfId,
        copyCodes: [],
      };
      groups.set(key, g);
    }
    g.edition ??= r.edition;
    g.shelfId ??= r.shelfId;
    g.copyCodes.push(r.copyCode);
  }
  return Array.from(groups.values());
}
