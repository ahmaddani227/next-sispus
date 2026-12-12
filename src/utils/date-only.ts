import { formatDate } from "./format-date";

const TIME_ZONE = "Asia/Jakarta";
const MS_PER_DAY = 86_400_000;

/** Parse "YYYY-MM-DD" menjadi Date (UTC 00:00). */
export function parseYmd(ymd: string): Date {
  const [y, m, d] = ymd.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** Date -> "YYYY-MM-DD". */
export function toYmd(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Tanggal hari ini (zona WIB) sebagai Date-only (UTC 00:00). */
export function todayDateOnly(): Date {
  const ymd = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return parseYmd(ymd);
}

/** Tambah (atau kurangi) hari pada Date-only. */
export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

/** Selisih hari: a - b. */
export function diffInDays(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / MS_PER_DAY);
}

/** Tambah hari pada string "YYYY-MM-DD". */
export function addDaysYmd(ymd: string, days: number): string {
  return toYmd(addDays(parseYmd(ymd), days));
}

/** "YYYY-MM-DD" -> "15 Jan 2024" (format Indonesia). */
export function formatYmd(
  value: string | Date | null | undefined,
  options?: { shortMonth?: boolean }
): string {
  if (!value) return "-";
  const ymd = typeof value === "string" ? value : toYmd(value);
  const [y, m, d] = ymd.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return "-";
  return formatDate(new Date(y, m - 1, d), options);
}