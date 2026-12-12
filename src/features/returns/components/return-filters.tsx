"use client";

import { Search, RotateCcw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import type {
  ReturnFilterState,
  ReturnFilterStatus,
} from "../types/returns.types";

interface ReturnFiltersProps {
  filters: ReturnFilterState;
  onFilterChange: <K extends keyof ReturnFilterState>(
    key: K,
    value: ReturnFilterState[K]
  ) => void;
  onReset: () => void;
}

export function ReturnFilters({
  filters,
  onFilterChange,
  onReset,
}: ReturnFiltersProps) {
  return (
    <Card className="p-4 rounded-xl border border-border shadow-xs bg-card">
      <div className="flex flex-col md:flex-row items-center gap-3">
        <div className="relative w-full md:flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            id="return-search"
            placeholder="Cari NIS, nama siswa, judul buku, atau kode eksemplar..."
            value={filters.searchQuery}
            onChange={(e) => onFilterChange("searchQuery", e.target.value)}
            className="pl-9 text-xs bg-muted/40 border-border focus:bg-background"
          />
        </div>

        <Select
          value={filters.status}
          onValueChange={(v) => onFilterChange("status", v as ReturnFilterStatus)}
        >
          <SelectTrigger
            id="return-status-filter"
            className="w-full md:w-48 text-xs bg-muted/40 border-border focus:bg-background"
          >
            <SelectValue placeholder="Semua Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            <SelectItem value="late">Terlambat</SelectItem>
            <SelectItem value="due-today">Jatuh Tempo Hari Ini</SelectItem>
            <SelectItem value="on-time">Belum Jatuh Tempo</SelectItem>
          </SelectContent>
        </Select>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onReset}
          className="gap-1.5 text-xs whitespace-nowrap bg-muted/40 border-border text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Filter
        </Button>
      </div>
    </Card>
  );
}
