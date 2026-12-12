"use client";

import { BookOpen, CalendarClock, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ExtensionCandidateItem } from "../types/loan-extensions.types";

interface SelectedBookBannerProps {
  selected: ExtensionCandidateItem | null;
  onOpenForm: (id: string) => void;
}

export function SelectedBookBanner({
  selected,
  onOpenForm,
}: SelectedBookBannerProps) {
  if (!selected) return null;

  return (
    <div className="p-4 sm:p-5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/40 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-all">
      <div className="flex items-start sm:items-center gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-emerald-800 text-white flex items-center justify-center shrink-0 shadow-xs">
          <BookOpen className="w-5 h-5 text-emerald-100" />
        </div>
        <div>
          <div className="flex items-center gap-2 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 tracking-wide uppercase flex-wrap">
            <span className="px-1.5 py-0.2 rounded bg-emerald-200/70 dark:bg-emerald-900 text-emerald-900 dark:text-emerald-100">
              EKSEMPLAR TERPILIH
            </span>
            <span className="text-muted-foreground font-medium lowercase">
              {selected.canExtend
                ? "• siap diajukan proses perpanjangan due date"
                : `• ${selected.blockReason}`}
            </span>
          </div>
          <h3 className="text-sm sm:text-base font-bold text-foreground mt-0.5">
            {selected.judul}{" "}
            <span className="font-mono text-emerald-800 dark:text-emerald-300 font-semibold">
              ({selected.kode})
            </span>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Peminjam: <b className="text-foreground">{selected.nama}</b> (NIS:{" "}
            <span className="font-mono">{selected.nis}</span> • {selected.kelas})
          </p>
        </div>
      </div>

      <Button
        type="button"
        onClick={() => onOpenForm(selected.id)}
        disabled={!selected.canExtend}
        className="w-full md:w-auto bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-800 text-white font-bold text-xs h-9 px-4 gap-2 shadow-xs cursor-pointer disabled:opacity-50"
      >
        {selected.canExtend ? (
          <CalendarClock className="w-4 h-4 text-emerald-200" />
        ) : (
          <Lock className="w-4 h-4 text-emerald-200" />
        )}
        <span>
          {selected.canExtend
            ? "Proses Perpanjangan Buku Ini"
            : "Tidak Dapat Diperpanjang"}
        </span>
      </Button>
    </div>
  );
}
