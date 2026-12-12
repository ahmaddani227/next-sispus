"use client";

import { BadgeCheck, BookX, Trash2 } from "lucide-react";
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
import { ObligationStatusBadge, ObligationTypeBadge } from "./case-badges";
import type { ObligationItem } from "../types/cases.types";

interface ObligationTableProps {
  items: ObligationItem[];
  total: number;
  page: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onResolve: (item: ObligationItem) => void;
  onDelete: (item: ObligationItem) => void;
}

export function ObligationTable({
  items,
  total,
  page,
  totalPages,
  pageSize,
  onPageChange,
  onResolve,
  onDelete,
}: ObligationTableProps) {
  const start = (page - 1) * pageSize;
  const end = Math.min(start + items.length, total);

  return (
    <TableCard>
      <TableCardHeader
        title="Kewajiban Buku Rusak & Hilang"
        description="Siswa diblokir dari peminjaman baru selama kewajiban masih menunggu verifikasi."
        actions={
          <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 flex items-center justify-center">
            <BookX className="w-4 h-4" />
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
              <TableHead className="py-3.5 px-4">KEWAJIBAN</TableHead>
              <TableHead className="py-3.5 px-4">DICATAT</TableHead>
              <TableHead className="py-3.5 px-4">STATUS</TableHead>
              <TableHead className="py-3.5 px-4 text-center">AKSI</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-border text-xs text-foreground">
            {items.length === 0 ? (
              <TableEmptyState
                asTableRow
                colSpan={7}
                title="Belum ada kewajiban buku"
                description="Kewajiban dibuat otomatis saat buku dikembalikan rusak atau dilaporkan hilang."
              />
            ) : (
              items.map((o, idx) => (
                <TableRow key={o.id} className="transition-colors hover:bg-muted/30">
                  <TableCell className="py-3.5 px-4 text-center font-mono font-semibold text-muted-foreground">
                    {start + idx + 1}
                  </TableCell>
                  <TableCell className="py-3.5 px-4">
                    <div className="font-bold text-foreground">{o.studentName}</div>
                    <div className="text-[11px] text-muted-foreground font-mono">
                      NIS {o.nis}
                      {o.className ? ` · ${o.className}` : ""}
                    </div>
                  </TableCell>
                  <TableCell className="py-3.5 px-4 max-w-64">
                    <div className="font-semibold truncate" title={o.bookTitle}>
                      {o.bookTitle}
                    </div>
                    <div className="text-[11px] text-muted-foreground font-mono">
                      {o.copyCode}
                    </div>
                  </TableCell>
                  <TableCell className="py-3.5 px-4">
                    <ObligationTypeBadge type={o.type} problemType={o.problemType} />
                  </TableCell>
                  <TableCell className="py-3.5 px-4 font-mono text-[11px] text-muted-foreground">
                    {formatYmd(o.createdAt)}
                    {o.resolvedAt && (
                      <div>Selesai {formatYmd(o.resolvedAt)}</div>
                    )}
                  </TableCell>
                  <TableCell className="py-3.5 px-4">
                    <ObligationStatusBadge status={o.status} />
                    {o.verifiedByName && (
                      <div className="mt-1 text-[11px] text-muted-foreground">
                        oleh {o.verifiedByName}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="py-3.5 px-4 text-center">
                    {o.status === "PENDING" ? (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => onResolve(o)}
                        className="gap-1.5 text-xs font-bold bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-800 text-white cursor-pointer"
                      >
                        <BadgeCheck className="w-3.5 h-3.5" />
                        Verifikasi
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-xs"
                        onClick={() => onDelete(o)}
                        title="Hapus riwayat kewajiban terverifikasi"
                        className="w-7 h-7 text-rose-700 hover:bg-rose-50 border-rose-200 dark:text-rose-400 dark:border-rose-900 dark:hover:bg-rose-950/50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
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
        itemLabel="kewajiban"
        currentPage={page}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />
    </TableCard>
  );
}
