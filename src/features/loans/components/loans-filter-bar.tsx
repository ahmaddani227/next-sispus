"use client";

import { Search, ScanLine, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ClassOption, LoanFilterState } from "../types/loans.types";

interface LoansFilterBarProps {
  filters: LoanFilterState;
  classes: ClassOption[];
  onFilterChange: (newFilters: Partial<LoanFilterState>) => void;
  onResetFilter: () => void;
  onOpenScanner?: () => void;
}

export function LoansFilterBar({
  filters,
  classes,
  onFilterChange,
  onResetFilter,
  onOpenScanner,
}: LoansFilterBarProps) {
  return (
    <Card className="p-4 space-y-3 bg-white dark:bg-card border-slate-200 dark:border-border shadow-xs rounded-xl">
      {/* Row 1: Search & Barcode Scan Shortcut */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onFilterChange({ search: e.target.value })}
            placeholder="Cari nama siswa peminjam, NIS, judul buku, atau kode eksemplar..."
            className="w-full pl-10 pr-4 py-2 text-xs text-slate-800 dark:text-foreground bg-slate-50 dark:bg-slate-900/60 rounded-lg border border-slate-200 dark:border-border focus:bg-white dark:focus:bg-card focus:outline-hidden focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 placeholder-slate-400 dark:placeholder-slate-500 transition-colors"
          />
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={onOpenScanner}
          className="gap-2 border-emerald-700/70 text-emerald-800 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-900 font-bold shrink-0 cursor-pointer text-xs h-9 px-4 rounded-lg shadow-2xs"
        >
          <ScanLine className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          <span>Scan Kartu / Barcode</span>
        </Button>
      </div>

      {/* Row 2: Select Filters & Reset Button */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-0.5">
        <div>
          <select
            value={filters.classId}
            onChange={(e) => onFilterChange({ classId: e.target.value })}
            className="w-full h-8.5 px-3 py-1 text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-card rounded-lg border border-slate-300 dark:border-border focus:outline-hidden focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 cursor-pointer transition-colors"
          >
            <option value="all">Semua Kelas / Rombel</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.name}>
                {cls.name} ({cls.academicYear})
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={filters.status}
            onChange={(e) =>
              onFilterChange({
                status: e.target.value as LoanFilterState["status"],
              })
            }
            className="w-full h-8.5 px-3 py-1 text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-card rounded-lg border border-slate-300 dark:border-border focus:outline-hidden focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 cursor-pointer transition-colors"
          >
            <option value="BORROWED">Dipinjam / Aktif (BORROWED)</option>
            <option value="RETURNED">Sudah Dikembalikan (RETURNED)</option>
            <option value="PROBLEM">Bermasalah (Rusak / Hilang)</option>
            <option value="ALL">Semua Status Sirkulasi</option>
          </select>
        </div>

        <div>
          <select
            value={filters.duePeriod}
            onChange={(e) =>
              onFilterChange({
                duePeriod: e.target.value as LoanFilterState["duePeriod"],
              })
            }
            className="w-full h-8.5 px-3 py-1 text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-card rounded-lg border border-slate-300 dark:border-border focus:outline-hidden focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 cursor-pointer transition-colors"
          >
            <option value="all">Semua Jatuh Tempo</option>
            <option value="today">Jatuh Tempo Hari Ini</option>
            <option value="week">Jatuh Tempo Pekan Ini (0–7 H)</option>
            <option value="overdue">Sudah Terlambat (Overdue)</option>
          </select>
        </div>

        <div>
          <Button
            type="button"
            variant="ghost"
            onClick={onResetFilter}
            className="w-full h-8.5 gap-1.5 text-xs text-slate-600 dark:text-slate-400 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-semibold rounded-lg"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Reset Filter</span>
          </Button>
        </div>
      </div>
    </Card>
  );
}
