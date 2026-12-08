"use client"

import { SlidersHorizontal, Info, RotateCcw } from "lucide-react"
import { CatalogFilterState, BookStatus, BookTahun, ZoneInfo } from "../types/catalog.types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"

interface CatalogFiltersProps {
  filters: CatalogFilterState
  zones: ZoneInfo[]
  onFilterChange: <K extends keyof CatalogFilterState>(key: K, value: CatalogFilterState[K]) => void
  onResetFilters: () => void
}

export function CatalogFilters({
  filters,
  zones,
  onFilterChange,
  onResetFilters,
}: CatalogFiltersProps) {
  return (
    <aside className="w-full lg:w-80 shrink-0 space-y-4">
      {/* Main Filter Card */}
      <Card className="bg-white dark:bg-card rounded-xl shadow-xs border-slate-200 dark:border-border">
        <CardHeader className="p-5 pb-4 flex flex-row items-center justify-between border-b border-slate-100 dark:border-border space-y-0">
          <CardTitle className="text-sm font-bold text-slate-800 dark:text-foreground flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#166534] dark:text-emerald-400" />
            <span>Filter Buku</span>
          </CardTitle>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onResetFilters}
            className="h-auto p-0 text-xs font-semibold text-[#166534] hover:text-[#14532d] dark:text-emerald-400 dark:hover:text-emerald-300 hover:bg-transparent flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </Button>
        </CardHeader>

        <CardContent className="p-5 pt-4 space-y-4">

          {/* Zona Rak */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
              Zona Rak Perpustakaan
            </Label>
            <select
              value={filters.shelfId}
              onChange={(e) => onFilterChange("shelfId", e.target.value)}
              className="w-full bg-slate-50 dark:bg-muted/40 text-slate-800 dark:text-foreground rounded-lg px-3 py-2 text-xs font-medium focus:outline-none focus:bg-white dark:focus:bg-card border border-slate-200 dark:border-border focus:border-emerald-600 dark:focus:border-emerald-500 transition-colors"
            >
              <option value="semua" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Semua Zona Rak</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                  Rak {z.badge} - {z.shortTitle}
                </option>
              ))}
            </select>
          </div>

          {/* Status Ketersediaan */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
              Status Ketersediaan
            </Label>
            <select
              value={filters.status}
              onChange={(e) => onFilterChange("status", e.target.value as BookStatus)}
              className="w-full bg-slate-50 dark:bg-muted/40 text-slate-800 dark:text-foreground rounded-lg px-3 py-2 text-xs font-medium focus:outline-none focus:bg-white dark:focus:bg-card border border-slate-200 dark:border-border focus:border-emerald-600 dark:focus:border-emerald-500 transition-colors"
            >
              <option value="semua" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Semua Status Koleksi</option>
              <option value="tersedia" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Hanya yang Siap di Rak (Tersedia)</option>
              <option value="dipinjam" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Koleksi yang Sedang Dipinjam</option>
            </select>
          </div>

          {/* Tahun Terbit */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
              Tahun Terbit
            </Label>
            <select
              value={filters.tahun}
              onChange={(e) => onFilterChange("tahun", e.target.value as BookTahun)}
              className="w-full bg-slate-50 dark:bg-muted/40 text-slate-800 dark:text-foreground rounded-lg px-3 py-2 text-xs font-medium focus:outline-none focus:bg-white dark:focus:bg-card border border-slate-200 dark:border-border focus:border-emerald-600 dark:focus:border-emerald-500 transition-colors"
            >
              <option value="semua" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Semua Tahun Terbit</option>
              <option value="2023-2024" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Terbaru (2023 - 2024)</option>
              <option value="2020-2022" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">2020 - 2022</option>
              <option value="klasik" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Klasik &amp; Edisi Standar</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Student Quick Tip Box */}
      <Card className="bg-slate-50 dark:bg-card rounded-xl shadow-none border-slate-200/80 dark:border-border">
        <CardContent className="p-4 space-y-2">
          <div className="flex items-center gap-2 text-[#166534] dark:text-emerald-400">
            <Info className="w-4 h-4 shrink-0" />
            <h4 className="text-xs font-bold text-slate-800 dark:text-foreground">Petunjuk Pencarian Cepat</h4>
          </div>
          <p className="text-xs text-slate-600 dark:text-muted-foreground leading-relaxed">
            Catat <strong className="text-slate-800 dark:text-slate-200">Kode Panggil</strong> (misal:{" "}
            <em className="font-mono text-emerald-800 dark:text-emerald-300">COPY-001</em>) lalu periksa langsung ke
            nomor rak yang tertera di kartu buku. Tunjukkan Kartu Siswa (KTA) di loket sirkulasi saat
            meminjam.
          </p>
        </CardContent>
      </Card>
    </aside>
  )
}
