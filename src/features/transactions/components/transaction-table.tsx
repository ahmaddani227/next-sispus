"use client";

import { Eye, History, Trash2 } from "lucide-react";
import {
  TableCard,
  TableCardHeader,
  TableEmptyState,
  TablePagination,
} from "@/components/shared/table-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type {
  TransactionDisplayStatus,
  TransactionHistoryItem,
} from "../types/transactions.types";

interface TransactionTableProps {
  items: TransactionHistoryItem[];
  totalCount: number;
  page: number;
  totalPages: number;
  pageSize: number;
  hasActiveFilters: boolean;
  onPageChange: (page: number) => void;
  onResetFilters: () => void;
  onViewDetail: (item: TransactionHistoryItem) => void;
  onDelete: (item: TransactionHistoryItem) => void;
}

function renderStatusBadge(status: TransactionDisplayStatus) {
  switch (status) {
    case "RETURNED":
      return (
        <Badge variant="success" dot>
          Dikembalikan
        </Badge>
      );
    case "BORROWED":
      return (
        <Badge variant="info" dot>
          Dipinjam
        </Badge>
      );
    case "OVERDUE":
      return (
        <Badge variant="danger" dot>
          Terlambat
        </Badge>
      );
    case "DAMAGED":
      return (
        <Badge variant="warning" dot>
          Rusak
        </Badge>
      );
    case "LOST":
      return (
        <Badge variant="danger" dot>
          Hilang
        </Badge>
      );
  }
}

export function TransactionTable({
  items,
  totalCount,
  page,
  totalPages,
  pageSize,
  hasActiveFilters,
  onPageChange,
  onResetFilters,
  onViewDetail,
  onDelete,
}: TransactionTableProps) {
  const startIdx = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIdx = Math.min(page * pageSize, totalCount);
  const currentRange = totalCount === 0 ? "0" : `${startIdx} - ${endIdx}`;

  return (
    <TableCard>
      <TableCardHeader
        title="Daftar Riwayat Transaksi Sirkulasi"
        description="Seluruh catatan peminjaman, pengembalian, perpanjangan, dan kasus buku dari database"
        badge={
          <Badge variant="neutral" className="font-data-mono">
            {totalCount} transaksi
          </Badge>
        }
      />

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40 border-b border-border text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              <TableHead className="px-4 py-3">Kode &amp; Peminjam</TableHead>
              <TableHead className="px-4 py-3">Buku &amp; Eksemplar</TableHead>
              <TableHead className="px-4 py-3">Tgl Pinjam</TableHead>
              <TableHead className="px-4 py-3">Jatuh Tempo</TableHead>
              <TableHead className="px-4 py-3">Tgl Kembali</TableHead>
              <TableHead className="px-4 py-3 text-center">Status</TableHead>
              <TableHead className="px-4 py-3 text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {items.length === 0 ? (
              <TableEmptyState
                asTableRow
                colSpan={7}
                icon={<History className="w-6 h-6 stroke-[1.5]" />}
                title={
                  hasActiveFilters
                    ? "Tidak ada riwayat transaksi yang cocok"
                    : "Belum ada riwayat transaksi"
                }
                description={
                  hasActiveFilters
                    ? "Coba ubah kata kunci pencarian atau reset filter yang sedang aktif."
                    : "Riwayat peminjaman dan pengembalian buku siswa akan tercatat secara otomatis di sini."
                }
                action={
                  hasActiveFilters ? (
                    <Button type="button" variant="outline" size="sm" onClick={onResetFilters}>
                      Reset Filter
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              items.map((item) => (
                <TableRow
                  key={item.id}
                  className={cn(
                    item.displayStatus === "RETURNED" &&
                      "bg-slate-50/30 dark:bg-slate-900/20"
                  )}
                >
                  <TableCell className="px-4 py-3 align-top">
                    <p className="font-bold text-foreground leading-tight">{item.studentName}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      NIS: <span className="font-data-mono">{item.studentNis}</span> •{" "}
                      {item.className}
                    </p>
                    <p className="font-data-mono text-[10px] text-muted-foreground mt-0.5">
                      {item.transactionCode}
                    </p>
                  </TableCell>

                  <TableCell className="px-4 py-3 align-top max-w-[260px]">
                    <p className="font-semibold text-foreground line-clamp-1" title={item.bookTitle}>
                      {item.bookTitle}
                    </p>
                    <p className="font-data-mono text-[11px] text-muted-foreground mt-0.5">
                      {item.copyCode}
                    </p>
                    <p className="text-[11px] text-muted-foreground line-clamp-1">
                      {item.shelfLabel}
                    </p>
                  </TableCell>

                  <TableCell className="px-4 py-3 align-top whitespace-nowrap text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{item.loanDateLabel}</span>
                    {item.extensionsCount > 0 && (
                      <p className="text-[11px] text-blue-600 dark:text-blue-400 mt-0.5">
                        +{item.extensionsCount}x perpanjangan
                      </p>
                    )}
                  </TableCell>

                  <TableCell className="px-4 py-3 align-top whitespace-nowrap text-xs">
                    <span
                      className={cn(
                        "font-semibold",
                        item.displayStatus === "OVERDUE"
                          ? "text-rose-600 dark:text-rose-400 font-bold"
                          : "text-foreground"
                      )}
                    >
                      {item.dueDateLabel}
                    </span>
                    {item.isLate && (
                      <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium mt-0.5">
                        Terlambat {item.lateDays} hari
                      </p>
                    )}
                  </TableCell>

                  <TableCell className="px-4 py-3 align-top whitespace-nowrap text-xs">
                    {item.returnedAtLabel ? (
                      <>
                        <span className="font-medium text-foreground">{item.returnedAtLabel}</span>
                        {item.returnedTimeWib && (
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            {item.returnedTimeWib}
                          </p>
                        )}
                      </>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>

                  <TableCell className="px-4 py-3 align-top text-center whitespace-nowrap">
                    <div className="flex flex-col items-center gap-1">
                      {renderStatusBadge(item.displayStatus)}
                      {(item.sanctionsCount > 0 || item.obligationsCount > 0) && (
                        <span className="text-[10px] font-medium text-amber-700 dark:text-amber-400">
                          {item.sanctionsCount > 0 && `${item.sanctionsCount} sanksi`}
                          {item.sanctionsCount > 0 && item.obligationsCount > 0 && " • "}
                          {item.obligationsCount > 0 && `${item.obligationsCount} kewajiban`}
                        </span>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="px-4 py-3 align-top text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => onViewDetail(item)}
                        className="gap-1 cursor-pointer"
                        title="Lihat detail transaksi"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Detail
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="icon-xs"
                        disabled={!item.canDelete}
                        onClick={() => onDelete(item)}
                        title={
                          item.canDelete
                            ? "Hapus riwayat transaksi"
                            : item.deleteBlockedReason ?? "Riwayat transaksi tidak dapat dihapus"
                        }
                        className={cn(
                          item.canDelete
                            ? "text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-700 cursor-pointer"
                            : "opacity-45 cursor-not-allowed"
                        )}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="sr-only">Hapus riwayat transaksi</span>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <TablePagination
        currentRange={currentRange}
        totalCount={totalCount}
        itemLabel="transaksi"
        currentPage={page}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />
    </TableCard>
  );
}
