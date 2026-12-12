"use client";

import { HeaderBanner } from "@/components/shared/header-banner";
import { MetricCards, type MetricCardProps } from "@/components/shared/metric-cards";
import { useReturns } from "../hooks/use-returns";
import { ReturnFilters } from "./return-filters";
import { ReturnTable } from "./return-table";
import { ReturnProcessDialog } from "./return-process-dialog";
import type { ActiveLoanItem } from "../types/returns.types";

const PAGE_SIZE = 10;

interface ReturnsProps {
  initialItems: ActiveLoanItem[];
  initialToday: string;
}

export default function Returns({ initialItems, initialToday }: ReturnsProps) {
  const {
    today,
    filters,
    stats,
    filteredCount,
    paginatedItems,
    currentPage,
    totalPages,
    selectedItem,
    isProcessing,
    setCurrentPage,
    setSelectedItem,
    handleFilterChange,
    handleResetFilter,
    handleSubmitReturn,
  } = useReturns(initialItems, initialToday);

  const metrics: MetricCardProps[] = [
    {
      id: "active",
      title: "Sedang Dipinjam",
      value: stats.total,
      unit: "Eksemplar",
      badgeText: "Aktif",
      badgeVariant: "info",
      description: "Buku yang belum dikembalikan",
      icon: "arrow-left-right",
    },
    {
      id: "late",
      title: "Terlambat",
      value: stats.late,
      unit: "Eksemplar",
      badgeText: "Berpotensi skorsing",
      badgeVariant: "danger",
      description: "Sudah melewati jatuh tempo",
      icon: "alert-triangle",
      highlightColor: "text-rose-700 dark:text-rose-400",
    },
    {
      id: "due-today",
      title: "Jatuh Tempo Hari Ini",
      value: stats.dueToday,
      unit: "Eksemplar",
      badgeText: "Segera",
      badgeVariant: "warning",
      description: "Batas pengembalian jatuh hari ini",
      icon: "clock",
      highlightColor: "text-amber-700 dark:text-amber-400",
    },
    {
      id: "on-time",
      title: "Belum Jatuh Tempo",
      value: stats.onTime,
      unit: "Eksemplar",
      badgeText: "Aman",
      badgeVariant: "emerald",
      description: "Masih dalam masa peminjaman",
      icon: "check-circle",
      highlightColor: "text-emerald-700 dark:text-emerald-400",
    },
  ];

  return (
    <div className="space-y-6">
      <HeaderBanner
        title="Pengembalian Buku"
        description="Proses pengembalian per eksemplar. Sistem menghitung keterlambatan, membuat skorsing otomatis, serta mencatat kewajiban untuk buku rusak atau hilang."
      />

      <section aria-labelledby="returns-metrics-heading">
        <h2 id="returns-metrics-heading" className="sr-only">
          Ringkasan Pengembalian
        </h2>
        <MetricCards items={metrics} columns={4} />
      </section>

      <ReturnFilters
        filters={filters}
        onFilterChange={handleFilterChange}
        onReset={handleResetFilter}
      />

      <section aria-labelledby="returns-table-heading">
        <h2 id="returns-table-heading" className="sr-only">
          Daftar Buku yang Sedang Dipinjam
        </h2>
        <ReturnTable
          items={paginatedItems}
          totalFiltered={filteredCount}
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={PAGE_SIZE}
          onPageChange={setCurrentPage}
          onProcess={setSelectedItem}
        />
      </section>

      <ReturnProcessDialog
        item={selectedItem}
        today={today}
        isLoading={isProcessing}
        onOpenChange={(open) => {
          if (!open) setSelectedItem(null);
        }}
        onSubmit={handleSubmitReturn}
      />
    </div>
  );
}
