"use client";

import { Search, ScanLine, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type {
  ExtensionFilterState,
  ExtensionStatsSummary,
} from "../types/loan-extensions.types";
import { cn } from "@/lib/utils";

interface ExtensionFilterBarProps {
  filters: ExtensionFilterState;
  stats: ExtensionStatsSummary;
  totalCandidates: number;
  onFilterChange: (newFilters: Partial<ExtensionFilterState>) => void;
  onResetFilter: () => void;
  onOpenScanner?: () => void;
}

export function ExtensionFilterBar({
  filters,
  stats,
  totalCandidates,
  onFilterChange,
  onResetFilter,
  onOpenScanner,
}: ExtensionFilterBarProps) {
  const tabs = [
    { key: "all", label: `Semua Dipinjam (${totalCandidates})` },
    { key: "eligible", label: `Layak Perpanjang (${stats.eligibleCount})` },
    {
      key: "approaching",
      label: `Mendekati / Lewat Tempo (${stats.approachingDueCount})`,
    },
    { key: "maxed", label: `Kuota Penuh (${stats.maxedCount})` },
  ] as const;

  return (
    <Card className="p-4 space-y-3.5 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xs rounded-xl">
      <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onFilterChange({ search: e.target.value })}
            placeholder="Pindai barcode buku / cari judul, nama peminjam, NIS, atau kode transaksi..."
            className="w-full pl-10 pr-4 py-2 text-xs text-slate-800 dark:text-foreground bg-slate-50 dark:bg-slate-900/60 rounded-lg border border-slate-200 dark:border-border focus:bg-white dark:focus:bg-card focus:outline-hidden focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 placeholder-slate-400 dark:placeholder-slate-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={onOpenScanner}
            className="gap-2 border-emerald-700/70 text-emerald-800 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-900 font-bold shrink-0 cursor-pointer text-xs h-9 px-3.5 rounded-lg shadow-2xs"
          >
            <ScanLine className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span>Scan Barcode</span>
          </Button>

          <select
            value={filters.kuota}
            onChange={(e) =>
              onFilterChange({
                kuota: e.target.value as "all" | "sisa" | "max",
              })
            }
            className="h-9 px-3 py-1 text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-card rounded-lg border border-slate-300 dark:border-border focus:outline-hidden focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 cursor-pointer transition-colors"
          >
            <option value="all">Semua Status Kuota</option>
            <option value="sisa">Masih Ada Kuota</option>
            <option value="max">Maksimal Kuota</option>
          </select>

          <Button
            type="button"
            variant="ghost"
            onClick={onResetFilter}
            className="h-9 px-3 gap-1.5 text-xs text-slate-600 dark:text-slate-400 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-semibold rounded-lg shrink-0"
          >
            <RotateCw className="w-3.5 h-3.5 text-slate-500" />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-border/60">
        <div className="flex items-center gap-1.5 flex-wrap">
          {tabs.map((tab) => {
            const isActive = filters.tab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onFilterChange({ tab: tab.key })}
                className={cn(
                  "px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer",
                  isActive
                    ? "bg-emerald-800 text-white dark:bg-emerald-700 font-bold shadow-2xs"
                    : "bg-slate-100/70 hover:bg-slate-200/80 text-slate-700 dark:bg-slate-800/80 dark:hover:bg-slate-700 dark:text-slate-300"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-[11px] text-muted-foreground self-start sm:self-center">
          <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
          <span>Terhubung Real-Time PostgreSQL</span>
        </div>
      </div>
    </Card>
  );
}
