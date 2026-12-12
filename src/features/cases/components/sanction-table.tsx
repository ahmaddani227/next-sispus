"use client";

import { ShieldAlert, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import {
  TableCard,
  TableCardHeader,
  TableEmptyState,
  TablePagination,
} from "@/components/shared/table-card";
import { formatYmd } from "@/utils/date-only";
import { SanctionStatusBadge } from "./case-badges";
import type { SanctionItem } from "../types/cases.types";

interface SanctionTableProps {
  items: SanctionItem[];
  total: number;
  page: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onDelete: (item: SanctionItem) => void;
}

export function SanctionTable({
  items,
  total,
  page,
  totalPages,
  pageSize,
  onPageChange,
  onDelete,
}: SanctionTableProps) {
  const start = (page - 1) * pageSize;
  const end = Math.min(start + items.length, total);

  return (
    <TableCard>
      <TableCardHeader
        title="Skorsing Keterlambatan"
        description="Skorsing dibuat otomatis saat pengembalian terlambat dan berlaku sejak hari pengembalian."
        actions={
          <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 flex items-center justify-center">
            <ShieldAlert className="w-4 h-4" />
          </div>
        }
      />
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 border-b border-border text-[11px] font-bold uppercase tracking-wider text-muted-foreground hover:bg-muted/40">
              <TableHead className="py-3.5 px-4 w-12 text-center">NO</TableHead>
              <TableHead className="py-3.5 px-4">SISWA</TableHead>
              <TableHead className="py-3.5 px-4">BUKU</TableHead>
              <TableHead className="py-3.5 px-4 text-center">TERLAMBAT</TableHead>
              <TableHead className="py-3.5 px-4">MASA SKORSING</TableHead>
              <TableHead className="py-3.5 px-4">STATUS</TableHead>
              <TableHead className="py-3.5 px-4 text-center">AKSI</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-border text-xs text-foreground">
            {items.length === 0 ? (
              <TableEmptyState
                asTableRow
                colSpan={7}
                title="Belum ada data skorsing"
                description="Skorsing akan muncul di sini ketika ada buku yang dikembalikan terlambat."
              />
            ) : (
              items.map((s, idx) => (
                <TableRow key={s.id} className="transition-colors hover:bg-muted/30">
                  <TableCell className="py-3.5 px-4 text-center font-mono font-semibold text-muted-foreground">
                    {start + idx + 1}
                  </TableCell>
                  <TableCell className="py-3.5 px-4">
                    <div className="font-bold text-foreground">{s.studentName}</div>
                    <div className="text-[11px] text-muted-foreground font-mono">
                      NIS {s.nis}
                      {s.className ? ` · ${s.className}` : ""}
                    </div>
                  </TableCell>
                  <TableCell className="py-3.5 px-4 max-w-64">
                    <div className="font-semibold truncate" title={s.bookTitle}>
                      {s.bookTitle}
                    </div>
                    <div className="text-[11px] text-muted-foreground font-mono">
                      {s.copyCode}
                    </div>
                  </TableCell>
                  <TableCell className="py-3.5 px-4 text-center font-mono font-bold">
                    {s.lateDays} hari
                  </TableCell>
                  <TableCell className="py-3.5 px-4 font-mono text-[11px]">
                    {formatYmd(s.startDate)} – {formatYmd(s.endDate)}
                  </TableCell>
                  <TableCell className="py-3.5 px-4">
                    <SanctionStatusBadge status={s.status} />
                  </TableCell>
                  <TableCell className="py-3.5 px-4 text-center">
                    {s.status === "COMPLETED" ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-xs"
                        onClick={() => onDelete(s)}
                        title="Hapus riwayat skorsing selesai"
                        className="w-7 h-7 text-rose-700 hover:bg-rose-50 border-rose-200 dark:text-rose-400 dark:border-rose-900 dark:hover:bg-rose-950/50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <TablePagination
        currentCount={end}
        currentRange={total === 0 ? "0" : `${start + 1} - ${end}`}
        totalCount={total}
        itemLabel="sanksi"
        currentPage={page}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />
    </TableCard>
  );
}
