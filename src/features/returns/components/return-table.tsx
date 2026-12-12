"use client";

import { ArrowDownLeft, PackageCheck } from "lucide-react";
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
import { DueStatusBadge } from "./return-badges";
import type { ActiveLoanItem } from "../types/returns.types";

interface ReturnTableProps {
  items: ActiveLoanItem[];
  totalFiltered: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onProcess: (item: ActiveLoanItem) => void;
}

export function ReturnTable({
  items,
  totalFiltered,
  currentPage,
  totalPages,
  pageSize,
  onPageChange,
  onProcess,
}: ReturnTableProps) {
  const startIdx = (currentPage - 1) * pageSize;
  const endIdx = Math.min(startIdx + items.length, totalFiltered);

  return (
    <TableCard>
      <TableCardHeader
        title="Daftar Buku yang Sedang Dipinjam"
        description={`Menampilkan ${endIdx} dari ${totalFiltered} eksemplar yang belum dikembalikan`}
        actions={
          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
            <PackageCheck className="w-4 h-4" />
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
              <TableHead className="py-3.5 px-4">TGL PINJAM</TableHead>
              <TableHead className="py-3.5 px-4">JATUH TEMPO</TableHead>
              <TableHead className="py-3.5 px-4">STATUS</TableHead>
              <TableHead className="py-3.5 px-4 text-center">AKSI</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody className="divide-y divide-border text-xs text-foreground">
            {items.length === 0 ? (
              <TableEmptyState
                asTableRow
                colSpan={7}
                title="Tidak ada buku yang sedang dipinjam"
                description="Semua buku sudah dikembalikan, atau tidak ada data yang cocok dengan pencarian Anda."
              />
            ) : (
              items.map((item, idx) => (
                <TableRow key={item.id} className="transition-colors hover:bg-muted/30">
                  <TableCell className="py-3.5 px-4 text-center font-mono font-semibold text-muted-foreground">
                    {startIdx + idx + 1}
                  </TableCell>

                  <TableCell className="py-3.5 px-4">
                    <div className="font-bold text-foreground">{item.studentName}</div>
                    <div className="text-[11px] text-muted-foreground font-mono">
                      NIS {item.nis}
                      {item.className ? ` · ${item.className}` : ""}
                    </div>
                  </TableCell>

                  <TableCell className="py-3.5 px-4 max-w-64">
                    <div className="font-semibold text-foreground truncate" title={item.bookTitle}>
                      {item.bookTitle}
                    </div>
                    <div className="text-[11px] text-muted-foreground font-mono">
                      {item.copyCode}
                      {item.extensionCount > 0
                        ? ` · diperpanjang ${item.extensionCount}x`
                        : ""}
                    </div>
                  </TableCell>

                  <TableCell className="py-3.5 px-4 text-muted-foreground font-mono text-[11px]">
                    {formatYmd(item.loanDate)}
                  </TableCell>

                  <TableCell className="py-3.5 px-4 font-mono text-[11px] font-semibold">
                    {formatYmd(item.dueDate)}
                  </TableCell>

                  <TableCell className="py-3.5 px-4">
                    <DueStatusBadge item={item} />
                  </TableCell>

                  <TableCell className="py-3.5 px-4 text-center">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => onProcess(item)}
                      className="gap-1.5 text-xs font-bold bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-800 text-white"
                    >
                      <ArrowDownLeft className="w-3.5 h-3.5" />
                      Proses
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <TablePagination
        currentCount={endIdx}
        currentRange={totalFiltered === 0 ? "0" : `${startIdx + 1} - ${endIdx}`}
        totalCount={totalFiltered}
        itemLabel="eksemplar"
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />
    </TableCard>
  );
}
