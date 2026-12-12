"use client";

import { Laptop, BookOpen, Bell, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { CirculationSettings } from "@/lib/circulation/circulation-utils";
import type { ExtensionStatsSummary } from "../types/loan-extensions.types";

interface ExtensionStatsCardsProps {
  stats: ExtensionStatsSummary;
  settings: CirculationSettings;
}

export function ExtensionStatsCards({
  stats,
  settings,
}: ExtensionStatsCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Stat 1: Perpanjangan Hari Ini */}
      <Card className="p-4.5 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xs rounded-xl flex flex-col justify-between min-h-[145px]">
        <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Perpanjangan Hari Ini
          </span>
          <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
            <Laptop className="w-4 h-4" />
          </div>
        </div>

        <div className="my-2">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              {stats.extensionsTodayCount}
            </span>
            <Badge variant="success" size="sm" className="font-bold text-[10.5px]">
              Tercatat Hari Ini
            </Badge>
          </div>
        </div>

        <div className="text-[11.5px] text-muted-foreground flex items-center gap-1.5 border-t border-border/60 pt-2">
          <b className="font-semibold text-foreground">{stats.eligibleCount}</b> layak
          <span className="text-rose-500">•</span>
          <span className="text-rose-600 dark:text-rose-400 font-semibold">
            {stats.maxedCount} capai kuota max
          </span>
        </div>
      </Card>

      {/* Stat 2: Buku Status Pinjam */}
      <Card className="p-4.5 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xs rounded-xl flex flex-col justify-between min-h-[145px]">
        <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-500" />
            Buku Status Pinjam
          </span>
          <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center">
            <BookOpen className="w-4 h-4" />
          </div>
        </div>

        <div className="my-2">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-blue-700 dark:text-blue-400 tracking-tight">
              {stats.activeBorrowedCount}
            </span>
            <span className="text-xs font-semibold text-muted-foreground">
              Eksemplar Aktif
            </span>
          </div>
        </div>

        <div className="text-[11.5px] text-muted-foreground flex items-center justify-between border-t border-border/60 pt-2">
          <span>Status BORROWED di database</span>
          <Badge variant="info" size="sm" className="text-[10px] font-bold">
            {stats.eligibleCount} Siap Perpanjang
          </Badge>
        </div>
      </Card>

      {/* Stat 3: Mendekati Tempo (≤ H-2) */}
      <Card className="p-4.5 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xs rounded-xl flex flex-col justify-between min-h-[145px]">
        <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            Mendekati / Lewat Tempo
          </span>
          <div className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center">
            <Bell className="w-4 h-4" />
          </div>
        </div>

        <div className="my-2">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-amber-600 dark:text-amber-400 tracking-tight">
              {stats.approachingDueCount}
            </span>
            <span className="text-xs font-semibold text-muted-foreground">
              Eksemplar (≤ H-2)
            </span>
          </div>
        </div>

        <div className="text-[11.5px] text-amber-700 dark:text-amber-400 font-semibold flex items-center justify-between border-t border-border/60 pt-2">
          <span>Atensi Sirkulasi Cepat</span>
          <Badge variant="warning" size="sm" className="text-[10px] font-bold">
            PRIORITAS
          </Badge>
        </div>
      </Card>

      {/* Stat 4: Kebijakan Madrasah (Dynamic from system_settings) */}
      <Card className="p-4.5 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xs rounded-xl flex flex-col justify-between min-h-[145px]">
        <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-600" />
            Kebijakan Sistem
          </span>
          <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </div>

        <div className="my-2">
          <div className="flex items-start gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-emerald-800 dark:text-emerald-300 tracking-tight leading-none">
              Maks {settings.MAX_LOAN_EXTENSIONS}×
            </span>
            <Badge variant="success" size="sm" className="text-[10px] font-bold">
              System Settings
            </Badge>
          </div>
        </div>

        <div className="text-[11px] text-muted-foreground flex items-center justify-between border-t border-border/60 pt-2">
          <span>Default: +{settings.DEFAULT_EXTENSION_DAYS} Hari</span>
          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
            Aturan Aktif
          </span>
        </div>
      </Card>
    </div>
  );
}
