export interface CirculationSettings {
  MAX_ACTIVE_LOANS: number;
  DEFAULT_LOAN_DAYS: number;
  MAX_LOAN_EXTENSIONS: number;
  DEFAULT_EXTENSION_DAYS: number;
}

export const DEFAULT_CIRCULATION_SETTINGS: CirculationSettings = {
  MAX_ACTIVE_LOANS: 2,
  DEFAULT_LOAN_DAYS: 7,
  MAX_LOAN_EXTENSIONS: 1,
  DEFAULT_EXTENSION_DAYS: 7,
};

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

const FULL_MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

/**
 * Mengambil tanggal kalender hari ini pada zona waktu Asia/Jakarta (WIB)
 * dalam format "YYYY-MM-DD".
 */
export function getJakartaTodayYmd(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/**
 * Mengonversi string "YYYY-MM-DD" menjadi Date pada 00:00:00 UTC.
 */
export function ymdToUtcDate(ymd: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!match) {
    throw new Error(`Format tanggal tidak valid: ${ymd}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day, 0, 0, 0));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    throw new Error(`Tanggal kalender tidak valid: ${ymd}`);
  }
  return dt;
}

/**
 * Mengonversi Date dari kolom Prisma @db.Date menjadi string "YYYY-MM-DD".
 */
export function dateToYmd(d: Date): string {
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Menambah N hari kalender pada tanggal "YYYY-MM-DD".
 */
export function addDaysToYmd(ymd: string, days: number): string {
  const dt = ymdToUtcDate(ymd);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dateToYmd(dt);
}

/**
 * Menghitung selisih hari (toYmd - fromYmd) secara presisi berbasis kalender.
 */
export function diffYmdDays(fromYmd: string, toYmd: string): number {
  const fromMs = ymdToUtcDate(fromYmd).getTime();
  const toMs = ymdToUtcDate(toYmd).getTime();
  return Math.round((toMs - fromMs) / 86_400_000);
}

/**
 * Format "YYYY-MM-DD" ke tampilan bahasa Indonesia (mis. "25 Nov 2026" atau "25 November 2026").
 */
export function formatIndonesianYmd(ymd: string, shortMonth = true): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!match) return ymd || "-";
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const months = shortMonth ? SHORT_MONTHS : FULL_MONTHS;
  const monthName = months[monthIdx] ?? "";
  return `${String(day).padStart(2, "0")} ${monthName} ${year}`;
}

/**
 * Format timestamp (TIMESTAMPTZ) ke jam WIB (mis. "14:30 WIB").
 */
export function formatWibTime(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  return `${parts} WIB`;
}

/**
 * Format inisial nama maksimal 2 huruf kapital.
 */
export function getInitials(name: string): string {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .substring(0, 2)
      .toUpperCase() || "SM"
  );
}
