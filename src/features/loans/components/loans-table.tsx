"use client";

import {
  Eye,
  Edit,
  Trash2,
  ArrowDownLeft,
  ChevronLeft,
  ChevronRight,
  BookOpen,
} from "lucide-react";
import {
  TableCard,
  TableCardHeader,
  TableEmptyState,
} from "@/components/shared/table-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { LoanItem } from "../types/loans.types";
import { cn } from "@/lib/utils";

interface LoansTableProps {
  loans: LoanItem[];
  totalAll: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (newPage: number) => void;
  onOpenDetail: (loan: LoanItem) => void;
  onOpenEdit: (loan: LoanItem) => void;
  onOpenReturn: (loan: LoanItem) => void;
  onOpenDelete: (loan: LoanItem) => void;
  onResetFilter: () => void;
}

const avatarColorMap: Record<string, string> = {
  green:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300",
  blue: "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300",
  purple:
    "bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300",
  teal: "bg-teal-100 text-teal-800 dark:bg-teal-950/80 dark:text-teal-300",
  amber:
    "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300",
};

function renderStatusBadge(item: LoanItem) {
  switch (item.status) {
    case "BORROWED":
      if (item.remainingDays < 0) {
        return (
          <Badge variant="danger" dot className="text-[11px] py-1 px-2.5 font-semibold">
            Terlambat
          </Badge>
        );
      }
      return (
        <Badge variant="warning" dot className="text-[11px] py-1 px-2.5 font-semibold">
          Dipinjam
        </Badge>
      );
    case "RETURNED":
      return (
        <Badge variant="success" dot className="text-[11px] py-1 px-2.5 font-semibold">
          Dikembalikan
        </Badge>
      );
    case "DAMAGED":
      return (
        <Badge variant="danger" dot className="text-[11px] py-1 px-2.5 font-semibold">
          Rusak
        </Badge>
      );
    case "LOST":
      return (
        <Badge variant="neutral" dot className="text-[11px] py-1 px-2.5 font-semibold">
          Hilang
        </Badge>
      );
  }
}

export function LoansTable({
  loans,
  totalAll,
  currentPage,
  totalPages,
  pageSize,
  onPageChange,
  onOpenDetail,
  onOpenEdit,
  onOpenReturn,
  onOpenDelete,
  onResetFilter,
}: LoansTableProps) {
  const startIndex = (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(currentPage * pageSize, totalAll);

  return (
    <TableCard className="bg-white dark:bg-card border-slate-200 dark:border-border shadow-xs rounded-xl overflow-hidden">
      <TableCardHeader
        title="Daftar Transaksi Peminjaman & Sirkulasi Buku"
        description="Pantau data peminjaman eksemplar fisik dari database PostgreSQL secara real-time."
        badge={
          <Badge
            variant="outline"
            className="text-xs bg-slate-50 dark:bg-slate-900 border-border"
          >
            Total:{" "}
            <span className="font-bold text-foreground ml-1">
              {totalAll} Eksemplar
            </span>
          </Badge>
        }
      />

      <div className="overflow-x-auto scrollbar-thin">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/80 dark:bg-muted/40 border-b border-border">
              <TableHead className="w-12 text-center text-xs font-bold text-slate-700 dark:text-slate-300">
                NO
              </TableHead>
              <TableHead className="min-w-[220px] text-xs font-bold text-slate-700 dark:text-slate-300">
                SISWA PEMINJAM
              </TableHead>
              <TableHead className="min-w-[240px] text-xs font-bold text-slate-700 dark:text-slate-300">
                BUKU &amp; KODE EKSEMPLAR
              </TableHead>
              <TableHead className="min-w-[195px] text-xs font-bold text-slate-700 dark:text-slate-300">
                TANGGAL PINJAM &amp; TEMPO
              </TableHead>
              <TableHead className="w-32 text-center text-xs font-bold text-slate-700 dark:text-slate-300">
                STATUS
              </TableHead>
              <TableHead className="w-36 text-right pr-4 text-xs font-bold text-slate-700 dark:text-slate-300">
                AKSI
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loans.length === 0 ? (
              <TableEmptyState
                asTableRow
                icon={<BookOpen className="w-8 h-8 text-muted-foreground" />}
                title="Tidak Ada Data Transaksi Peminjaman"
                description="Belum ada transaksi peminjaman yang sesuai dengan filter atau silakan buat transaksi peminjaman baru."
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onResetFilter}
                    className="text-xs"
                  >
                    Reset Filter
                  </Button>
                }
                colSpan={6}
              />
            ) : (
              loans.map((item, idx) => {
                const rowNumber = (currentPage - 1) * pageSize + idx + 1;
                const isActive = item.status === "BORROWED";
                const canDelete = isActive;

                return (
                  <TableRow
                    key={item.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-muted/30 transition-colors border-b border-border"
                  >
                    <TableCell className="text-center font-mono text-xs text-muted-foreground">
                      {rowNumber}
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            "w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 select-none",
                            avatarColorMap[item.studentAvatarColor] ||
                              avatarColorMap.green
                          )}
                        >
                          {item.studentInitial}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-xs sm:text-sm text-foreground truncate">
                            {item.studentName}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-0.5">
                            <span className="font-mono text-[10.5px]">
                              {item.studentNis}
                            </span>
                            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                            <Badge
                              variant="outline"
                              size="sm"
                              className="text-[10px] px-1.5 py-0 border-emerald-300 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                            >
                              {item.studentClass}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="font-semibold text-xs text-foreground line-clamp-1">
                        {item.bookTitle}
                      </div>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="font-mono text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 px-1.5 py-0.5 rounded">
                          {item.copyCode}
                        </span>
                        <span className="text-[11px] text-muted-foreground truncate">
                          {item.bookAuthor}
                          {item.shelfName !== "Belum Ditetapkan" &&
                            ` • Rak ${item.shelfName}`}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="grid grid-cols-[48px_1fr] items-center gap-y-1 text-xs">
                        <span className="text-muted-foreground text-[11px]">
                          Pinjam:
                        </span>
                        <span className="font-medium text-foreground text-[11px] font-mono">
                          {item.loanDateLabel}
                        </span>
                        <span className="text-muted-foreground text-[11px]">
                          Tempo:
                        </span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={cn(
                              "font-bold font-mono text-[11px]",
                              item.tone === "red"
                                ? "text-rose-600 dark:text-rose-400"
                                : item.tone === "orange"
                                ? "text-amber-700 dark:text-amber-400"
                                : "text-emerald-700 dark:text-emerald-400"
                            )}
                          >
                            {item.dueDateLabel}
                          </span>
                          <span
                            className={cn(
                              "text-[10px] font-bold px-1.5 py-0.2 rounded border",
                              item.tone === "red"
                                ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800"
                                : item.tone === "orange"
                                ? "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800"
                                : "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                            )}
                          >
                            {item.remainingDaysText}
                          </span>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="text-center">
                      {renderStatusBadge(item)}
                    </TableCell>

                    <TableCell className="text-right pr-4">
                      <div className="inline-flex items-center gap-1 justify-end">
                        <Button
                          variant="outline"
                          size="icon-xs"
                          onClick={() => onOpenDetail(item)}
                          className="w-7 h-7 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 hover:text-emerald-900 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/80 cursor-pointer"
                          title="Lihat Detail Transaksi & Validasi Siswa"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>

                        {isActive && (
                          <>
                            <Button
                              variant="outline"
                              size="icon-xs"
                              onClick={() => onOpenReturn(item)}
                              className="w-7 h-7 text-blue-700 hover:bg-blue-50 border-blue-200 dark:text-blue-300 dark:border-blue-800 dark:hover:bg-blue-950/50 cursor-pointer"
                              title="Proses Pengembalian Buku (GOOD / PROBLEM)"
                            >
                              <ArrowDownLeft className="w-3.5 h-3.5" />
                            </Button>

                            <Button
                              variant="outline"
                              size="icon-xs"
                              onClick={() => onOpenEdit(item)}
                              className="w-7 h-7 text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                              title="Edit Eksemplar / Jatuh Tempo"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </Button>

                            {canDelete && (
                              <Button
                                variant="outline"
                                size="icon-xs"
                                onClick={() => onOpenDelete(item)}
                                className="w-7 h-7 text-rose-700 hover:bg-rose-50 border-rose-200 dark:text-rose-400 dark:border-rose-900 dark:hover:bg-rose-950/50 cursor-pointer"
                                title="Batalkan / Hapus Transaksi Salah Input"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Footer */}
      <div className="p-4 border-t border-border bg-slate-50/50 dark:bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
        <div>
          Menampilkan{" "}
          <span className="font-semibold text-foreground">
            {totalAll > 0 ? startIndex : 0}
          </span>{" "}
          - <span className="font-semibold text-foreground">{endIndex}</span> dari{" "}
          <span className="font-semibold text-foreground">{totalAll}</span>{" "}
          eksemplar transaksi
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1}
            className="h-8 px-2.5 text-xs gap-1 border-border"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Sebelumnya</span>
          </Button>

          {Array.from({ length: totalPages }).map((_, i) => {
            const pageNum = i + 1;
            const isActive = pageNum === currentPage;
            return (
              <Button
                key={pageNum}
                variant={isActive ? "default" : "outline"}
                size="sm"
                onClick={() => onPageChange(pageNum)}
                className={cn(
                  "h-8 w-8 p-0 text-xs",
                  isActive
                    ? "bg-emerald-800 hover:bg-emerald-900 text-white font-bold"
                    : "border-border text-slate-700 dark:text-slate-300"
                )}
              >
                {pageNum}
              </Button>
            );
          })}

          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage >= totalPages}
            className="h-8 px-2.5 text-xs gap-1 border-border"
          >
            <span>Selanjutnya</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </TableCard>
  );
}
