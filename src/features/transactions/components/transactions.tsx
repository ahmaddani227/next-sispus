"use client";

import { RotateCcw, Search } from "lucide-react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { HeaderBanner } from "@/components/shared/header-banner";
import { MetricCards, type MetricCardProps } from "@/components/shared/metric-cards";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  TRANSACTIONS_PAGE_SIZE,
  useTransactions,
  type TransactionLateFilter,
  type TransactionStatusFilter,
} from "../hooks/use-transactions";
import { TransactionDetailDialog } from "./transaction-detail-dialog";
import { TransactionTable } from "./transaction-table";
import type { TransactionHistoryPageData } from "../types/transactions.types";

interface TransactionsProps {
  initialData: TransactionHistoryPageData;
}

const STATUS_LABELS: Record<TransactionStatusFilter, string> = {
  all: "Semua Status",
  RETURNED: "Dikembalikan",
  BORROWED: "Dipinjam",
  OVERDUE: "Terlambat",
  DAMAGED: "Rusak",
  LOST: "Hilang",
};

const LATE_LABELS: Record<TransactionLateFilter, string> = {
  all: "Semua Ketepatan",
  ontime: "Tepat Waktu",
  late: "Terlambat",
};

export function Transactions({ initialData }: TransactionsProps) {
  const {
    stats,
    classes,
    pagedItems,
    totalCount,
    page,
    totalPages,
    searchQuery,
    statusFilter,
    classFilter,
    lateFilter,
    hasActiveFilters,
    detailOpen,
    detailLoading,
    selectedDetail,
    detailError,
    deletingItem,
    isDeleting,
    setPage,
    setDeletingItem,
    changeSearch,
    changeStatus,
    changeClass,
    changeLate,
    resetFilters,
    openDetail,
    closeDetail,
    confirmDelete,
  } = useTransactions(initialData);

  const metrics: MetricCardProps[] = [
    {
      id: "total-transactions",
      title: "Total Riwayat",
      value: stats.totalRecords,
      unit: "Transaksi",
      badgeText: "Tercatat",
      badgeVariant: "neutral",
      description: "Seluruh item peminjaman dan pengembalian",
      icon: "arrow-left-right",
    },
    {
      id: "returned-transactions",
      title: "Dikembalikan",
      value: stats.returnedCount,
      unit: "Buku",
      badgeText: "Selesai",
      badgeVariant: "emerald",
      description: "Transaksi selesai dalam kondisi normal",
      icon: "check-circle",
      highlightColor: "text-emerald-700 dark:text-emerald-400",
    },
    {
      id: "active-transactions",
      title: "Sedang Dipinjam",
      value: stats.activeCount,
      unit: "Buku",
      badgeText: stats.overdueCount > 0 ? `${stats.overdueCount} terlambat` : "Aktif",
      badgeVariant: stats.overdueCount > 0 ? "danger" : "info",
      description: "Peminjaman yang belum dikembalikan",
      icon: "clock",
      highlightColor:
        stats.overdueCount > 0
          ? "text-rose-700 dark:text-rose-400"
          : "text-blue-700 dark:text-blue-400",
    },
    {
      id: "problem-transactions",
      title: "Kasus Rusak / Hilang",
      value: stats.problemCount,
      unit: "Kasus",
      badgeText: "Bermasalah",
      badgeVariant: stats.problemCount > 0 ? "warning" : "neutral",
      description: "Pengembalian dengan kondisi rusak atau hilang",
      icon: "alert-triangle",
      highlightColor:
        stats.problemCount > 0 ? "text-amber-700 dark:text-amber-400" : undefined,
    },
  ];

  return (
    <div className="space-y-6">
      <HeaderBanner
        title="Riwayat Transaksi"
        description="Telusuri seluruh arsip transaksi peminjaman dan pengembalian buku siswa. Anda dapat melihat detail lengkap setiap transaksi atau menghapus arsip transaksi yang sudah selesai dan bebas dari keterkaitan sanksi maupun kewajiban."
      />

      <section aria-labelledby="transactions-metrics-heading">
        <h2 id="transactions-metrics-heading" className="sr-only">
          Ringkasan Riwayat Transaksi
        </h2>
        <MetricCards items={metrics} columns={4} />
      </section>

      <Card className="p-4 rounded-xl border border-border shadow-xs bg-card">
        <div className="flex flex-col lg:flex-row items-center gap-3">
          <div className="relative w-full lg:flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              id="transactions-search"
              placeholder="Cari kode transaksi, NIS, nama siswa, judul buku, atau kode eksemplar..."
              value={searchQuery}
              onChange={(e) => changeSearch(e.target.value)}
              className="pl-9 text-xs bg-muted/40 border-border focus:bg-background"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex items-center gap-2.5 w-full lg:w-auto">
            <Select
              value={statusFilter}
              onValueChange={(v) => changeStatus(v as TransactionStatusFilter)}
            >
              <SelectTrigger
                id="transactions-status-filter"
                className="w-full lg:w-40 text-xs bg-muted/40 border-border focus:bg-background"
              >
                <SelectValue>{STATUS_LABELS[statusFilter]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Status</SelectItem>
                <SelectItem value="RETURNED">Dikembalikan</SelectItem>
                <SelectItem value="BORROWED">Dipinjam</SelectItem>
                <SelectItem value="OVERDUE">Terlambat</SelectItem>
                <SelectItem value="DAMAGED">Rusak</SelectItem>
                <SelectItem value="LOST">Hilang</SelectItem>
              </SelectContent>
            </Select>

            <Select value={classFilter} onValueChange={(v) => changeClass(String(v))}>
              <SelectTrigger
                id="transactions-class-filter"
                className="w-full lg:w-40 text-xs bg-muted/40 border-border focus:bg-background"
              >
                <SelectValue>
                  {classFilter === "all" ? "Semua Kelas" : classFilter}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Kelas</SelectItem>
                {classes.map((cls) => (
                  <SelectItem key={cls} value={cls}>
                    {cls}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={lateFilter}
              onValueChange={(v) => changeLate(v as TransactionLateFilter)}
            >
              <SelectTrigger
                id="transactions-late-filter"
                className="w-full lg:w-40 text-xs bg-muted/40 border-border focus:bg-background"
              >
                <SelectValue>{LATE_LABELS[lateFilter]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Ketepatan</SelectItem>
                <SelectItem value="ontime">Tepat Waktu</SelectItem>
                <SelectItem value="late">Terlambat</SelectItem>
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              className="gap-1.5 text-xs whitespace-nowrap bg-muted/40 border-border text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </Button>
          </div>
        </div>
      </Card>

      <section aria-label="Tabel riwayat transaksi">
        <TransactionTable
          items={pagedItems}
          totalCount={totalCount}
          page={page}
          totalPages={totalPages}
          pageSize={TRANSACTIONS_PAGE_SIZE}
          hasActiveFilters={hasActiveFilters}
          onPageChange={setPage}
          onResetFilters={resetFilters}
          onViewDetail={openDetail}
          onDelete={setDeletingItem}
        />
      </section>

      <TransactionDetailDialog
        open={detailOpen}
        onOpenChange={closeDetail}
        detail={selectedDetail}
        isLoading={detailLoading}
        error={detailError}
      />

      <ConfirmDialog
        open={Boolean(deletingItem)}
        onOpenChange={(open) => {
          if (!open) setDeletingItem(null);
        }}
        variant="danger"
        title="Hapus Riwayat Transaksi?"
        description={
          deletingItem ? (
            <>
              Riwayat transaksi <span className="font-bold text-foreground">{deletingItem.transactionCode}</span>{" "}
              untuk buku <span className="font-semibold text-foreground">{deletingItem.bookTitle}</span>{" "}
              (<span className="font-data-mono">{deletingItem.copyCode}</span>) atas nama{" "}
              <span className="font-semibold text-foreground">{deletingItem.studentName}</span> akan
              dihapus permanen beserta catatan perpanjangannya. Tindakan ini tidak dapat dibatalkan.
            </>
          ) : (
            ""
          )
        }
        confirmLabel="Ya, Hapus Riwayat"
        onConfirm={confirmDelete}
        isLoading={isDeleting}
        closeOnConfirm={false}
      />
    </div>
  );
}
