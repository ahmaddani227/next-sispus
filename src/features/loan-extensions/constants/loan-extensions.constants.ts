import { diffYmdDays, getJakartaTodayYmd } from "@/lib/circulation/circulation-utils";
import type { ExtensionCandidateItem } from "../types/loan-extensions.types";

export const AVATAR_COLOR_MAP: Record<string, string> = {
  a1: "bg-emerald-700 text-white dark:bg-emerald-800",
  a2: "bg-gradient-to-br from-indigo-600 to-blue-500 text-white",
  a4: "bg-emerald-900 text-white dark:bg-emerald-950",
  amber:
    "bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800",
  gray:
    "bg-slate-200 text-slate-800 border border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700",
};

export interface TempoInfoResult {
  tone: "red" | "amber" | "green";
  label: string;
  big?: boolean;
  red?: boolean;
}

export function getTempoInfo(r: ExtensionCandidateItem): TempoInfoResult {
  const todayYmd = getJakartaTodayYmd();
  const d = diffYmdDays(todayYmd, r.tempoYmd);

  if (d < 0) {
    return {
      tone: "red",
      big: true,
      label: `Terlambat ${Math.abs(d)} Hari`,
      red: true,
    };
  }
  if (d === 0) {
    if (r.used >= r.maxExtensions) {
      return {
        tone: "red",
        big: true,
        label: "Wajib Kembali Hari Ini",
        red: true,
      };
    }
    return { tone: "red", label: "Hari Ini", red: true };
  }
  if (d <= 2) {
    return { tone: "amber", label: `H-${d} Tempo` };
  }
  return { tone: "green", label: `${d} Hari Lagi` };
}

export function getKuotaLabel(used: number, maxExtensions: number): string {
  if (maxExtensions === 0) return "Perpanjangan Nonaktif";
  if (used >= maxExtensions) return `Maksimal Kuota (${used}/${maxExtensions})`;
  const sisa = maxExtensions - used;
  if (used === 0) return `Belum Pernah (Sisa ${sisa}×)`;
  return `Ke-${used} (Sisa ${sisa}×)`;
}
