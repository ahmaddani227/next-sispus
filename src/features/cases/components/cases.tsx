"use client";

import { RotateCcw, Search } from "lucide-react";
import { HeaderBanner } from "@/components/shared/header-banner";
import { MetricCards, type MetricCardProps } from "@/components/shared/metric-cards";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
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
import { cn } from "@/lib/utils";
import { CASES_PAGE_SIZE, useCases } from "../hooks/use-cases";
import { ObligationTable } from "./obligation-table";
import { ResolveObligationDialog } from "./resolve-obligation-dialog";
import { SanctionTable } from "./sanction-table";
import type { CasesData, CasesTab } from "../types/cases.types";

interface CasesProps {
  initialData: CasesData;
}

const TABS: { key: CasesTab; label: string }[] = [
  { key: "obligations", label: "Kewajiban Buku" },
  { key: "sanctions", label: "Skorsing" },
];

export default function Cases({ initialData }: CasesProps) {
  const {
    tab,
    searchQuery,
    statusFilter,
    stats,
    activeCount,
    page,
    totalPages,
    pagedSanctions,
    pagedObligations,
    resolving,
    deletingObligation,
    deletingSanction,
    isResolving,
    isDeleting,
    setPage,
    setResolving,
    setDeletingObligation,
    setDeletingSanction,
    changeTab,
    changeSearch,
    changeStatus,
    resetFilters,
    submitResolve,
    confirmDeleteObligation,
    confirmDeleteSanction,
  } = useCases(initialData);

  const metrics: MetricCardProps[] = [
    {
      id: "blocked",
      title: "Siswa Terblokir",
      value: stats.blockedStudents,
      unit: "Siswa",
      badgeText: "Tidak bisa meminjam",
      badgeVariant: "danger",
      description: "Memiliki skorsing aktif atau kewajiban menunggu",
      icon: "shield-alert",
      highlightColor: "text-rose-700 dark:text-rose-400",
    },
    {
      id: "active-sanctions",
      title: "Skorsing Aktif",
      value: stats.activeSanctions,
      unit: "Sanksi",
      badgeText: "Berlaku",
      badgeVariant: "warning",
      description: "Masa skorsing belum berakhir",
      icon: "clock",
      highlightColor: "text-amber-700 dark:text-amber-400",
    },
    {
      id: "pending",
      title: "Kewajiban Menunggu",
      value: stats.pendingObligations,
      unit: "Kasus",
      badgeText: "Perlu verifikasi",
      badgeVariant: "warning",
      description: "Perbaikan/penggantian buku belum selesai",
      icon: "alert-triangle",
      highlightColor: "text-amber-700 dark:text-amber-400",
    },
    {
      id: "resolved",
      title: "Kewajiban Selesai",
      value: stats.resolvedObligations,
      unit: "Kasus",
      badgeText: "Terverifikasi",
      badgeVariant: "emerald",
      description: "Sudah diperbaiki atau diganti",
      icon: "file-check",
      highlightColor: "text-emerald-700 dark:text-emerald-400",
    },
  ];

  const statusOptions =
    tab === "sanctions"
      ? [
          { value: "ACTIVE", label: "Aktif" },
          { value: "COMPLETED", label: "Selesai" },
        ]
      : [
          { value: "PENDING", label: "Menunggu" },
          { value: "RESOLVED", label: "Selesai" },
          { value: "CANCELLED", label: "Dibatalkan" },
        ];

  return (
    <div className="space-y-6">
      <HeaderBanner
        title="Manajemen Kasus"
        description="Pantau skorsing keterlambatan serta kewajiban perbaikan atau penggantian buku rusak dan hilang. Siswa dapat meminjam kembali setelah tidak ada skorsing aktif dan seluruh kewajiban diselesaikan."
      />

      <section aria-labelledby="cases-metrics-heading">
        <h2 id="cases-metrics-heading" className="sr-only">
          Ringkasan Kasus
        </h2>
        <MetricCards items={metrics} columns={4} />
      </section>

      <Card className="p-4 rounded-xl border border-border shadow-xs bg-card space-y-3">
        <div className="inline-flex rounded-lg bg-muted/60 p-1 gap-1" role="tablist">
          {TABS.map((t) => {
            const count =
              t.key === "sanctions" ? stats.activeSanctions : stats.pendingObligations;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => changeTab(t.key)}
                className={cn(
                  "px-3.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer",
                  tab === t.key
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t.label}
                {count > 0 && (
                  <span className="ml-1.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 text-[10px]">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col md:flex-row items-center gap-3">
          <div className="relative w-full md:flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              id="cases-search"
              placeholder="Cari NIS, nama siswa, judul buku, atau kode eksemplar..."
              value={searchQuery}
              onChange={(e) => changeSearch(e.target.value)}
              className="pl-9 text-xs bg-muted/40 border-border focus:bg-background"
            />
          </div>

          <Select value={statusFilter} onValueChange={(v) => changeStatus(String(v))}>
            <SelectTrigger
              id="cases-status-filter"
              className="w-full md:w-44 text-xs bg-muted/40 border-border focus:bg-background"
            >
              <SelectValue placeholder="Semua Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Status</SelectItem>
              {statusOptions.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetFilters}
            className="gap-1.5 text-xs whitespace-nowrap bg-muted/40 border-border text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filter
          </Button>
        </div>
      </Card>

      <section aria-label="Daftar kasus">
        {tab === "sanctions" ? (
          <SanctionTable
            items={pagedSanctions}
            total={activeCount}
            page={page}
            totalPages={totalPages}
            pageSize={CASES_PAGE_SIZE}
            onPageChange={setPage}
            onDelete={setDeletingSanction}
          />
        ) : (
          <ObligationTable
            items={pagedObligations}
            total={activeCount}
            page={page}
            totalPages={totalPages}
            pageSize={CASES_PAGE_SIZE}
            onPageChange={setPage}
            onResolve={setResolving}
            onDelete={setDeletingObligation}
          />
        )}
      </section>

      <ResolveObligationDialog
        item={resolving}
        isLoading={isResolving}
        onOpenChange={(open) => {
          if (!open) setResolving(null);
        }}
        onSubmit={submitResolve}
      />

      <ConfirmDialog
        open={Boolean(deletingObligation)}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setDeletingObligation(null);
        }}
        title="Hapus Riwayat Kewajiban?"
        description={
          deletingObligation
            ? `Riwayat kewajiban buku "${deletingObligation.bookTitle}" (${deletingObligation.copyCode}) milik ${deletingObligation.studentName} akan dihapus permanen.`
            : ""
        }
        confirmLabel="Hapus Kewajiban"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={confirmDeleteObligation}
      />

      <ConfirmDialog
        open={Boolean(deletingSanction)}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setDeletingSanction(null);
        }}
        title="Hapus Riwayat Skorsing?"
        description={
          deletingSanction
            ? `Riwayat skorsing keterlambatan milik ${deletingSanction.studentName} untuk buku "${deletingSanction.bookTitle}" (${deletingSanction.copyCode}) akan dihapus permanen.`
            : ""
        }
        confirmLabel="Hapus Skorsing"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={confirmDeleteSanction}
      />
    </div>
  );
}
