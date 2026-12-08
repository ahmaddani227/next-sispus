"use client";

import { Plus } from "lucide-react";
import { HeaderBanner } from "@/components/HeaderBanner";
import { MetricCards } from "@/components/MetricCards";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { LoansFilterBar } from "./LoansFilterBar";
import { LoansTable } from "./LoansTable";
import { LoanCreateDialog } from "./LoanCreateDialog";
import { LoanDetailDialog } from "./LoanDetailDialog";
import { LoanEditDialog } from "./LoanEditDialog";
import { LoanReturnDialog } from "./LoanReturnDialog";
import { LoanBarcodeScannerDialog } from "./LoanBarcodeScannerDialog";
import { useLoansManagement } from "../hooks/useLoansManagement";
import type { LoansPageData } from "../types/loans.types";

interface LoansManagementProps {
  initialData?: LoansPageData | null;
  newTransactionTrigger?: number;
}

export function LoansManagement({
  initialData = null,
  newTransactionTrigger = 0,
}: LoansManagementProps) {
  const {
    students,
    availableCopies,
    classes,
    settings,
    stats,
    filters,
    filteredLoans,
    paginatedLoans,
    page,
    pageSize,
    totalPages,
    setPage,
    handleFilterChange,
    handleResetFilter,
    isCreateOpen,
    setIsCreateOpen,
    isDetailOpen,
    setIsDetailOpen,
    isEditOpen,
    setIsEditOpen,
    isReturnOpen,
    setIsReturnOpen,
    isDeleteOpen,
    setIsDeleteOpen,
    isScannerOpen,
    setIsScannerOpen,
    selectedLoan,
    isSaving,
    isUpdating,
    isReturning,
    isDeleting,
    isCreatingStudent,
    handleOpenCreate,
    handleOpenDetail,
    handleOpenEdit,
    handleOpenReturn,
    handleOpenDelete,
    handleCreateLoan,
    handleUpdateLoan,
    handleProcessReturn,
    handleConfirmDelete,
    handleQuickCreateStudent,
    handlePrintSlip,
  } = useLoansManagement(initialData, newTransactionTrigger);

  return (
    <div className="space-y-6">
      <HeaderBanner
        title="Transaksi Peminjaman Buku"
        description={`Pencatatan sirkulasi peminjaman buku, validasi batas maksimal ${settings.MAX_ACTIVE_LOANS} buku aktif per siswa, pengecekan skorsing & kewajiban, dan pencatatan eksemplar fisik.`}
        actions={
          <Button
            type="button"
            onClick={handleOpenCreate}
            className="gap-2 bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-800 text-white font-bold text-xs h-9 px-4 shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4 text-emerald-200" />
            <span>+ Transaksi Peminjaman Baru</span>
          </Button>
        }
      />

      <section aria-labelledby="loan-stats-heading" className="flex flex-col">
        <h2 id="loan-stats-heading" className="sr-only">
          Statistik Operasional Sirkulasi Peminjaman
        </h2>
        <MetricCards items={stats} columns={4} />
      </section>

      <section aria-labelledby="loan-filter-heading">
        <h2 id="loan-filter-heading" className="sr-only">
          Pencarian dan Filter Peminjaman
        </h2>
        <LoansFilterBar
          filters={filters}
          classes={classes}
          onFilterChange={handleFilterChange}
          onResetFilter={handleResetFilter}
          onOpenScanner={() => setIsScannerOpen(true)}
        />
      </section>

      <section aria-labelledby="loan-table-heading">
        <h2 id="loan-table-heading" className="sr-only">
          Tabel Peminjaman Aktif dan Sirkulasi
        </h2>
        <LoansTable
          loans={paginatedLoans}
          totalAll={filteredLoans.length}
          currentPage={page}
          totalPages={totalPages}
          pageSize={pageSize}
          onPageChange={setPage}
          onOpenDetail={handleOpenDetail}
          onOpenEdit={handleOpenEdit}
          onOpenReturn={handleOpenReturn}
          onOpenDelete={handleOpenDelete}
          onResetFilter={handleResetFilter}
        />
      </section>

      <LoanCreateDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        students={students}
        availableCopies={availableCopies}
        classes={classes}
        settings={settings}
        isSaving={isSaving}
        isCreatingStudent={isCreatingStudent}
        onSave={handleCreateLoan}
        onQuickCreateStudent={handleQuickCreateStudent}
      />

      <LoanDetailDialog
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        loan={selectedLoan}
        settings={settings}
        onPrintSlip={handlePrintSlip}
        onOpenReturn={handleOpenReturn}
      />

      <LoanEditDialog
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        loan={selectedLoan}
        availableCopies={availableCopies}
        isUpdating={isUpdating}
        onSave={handleUpdateLoan}
      />

      <LoanReturnDialog
        open={isReturnOpen}
        onOpenChange={setIsReturnOpen}
        loan={selectedLoan}
        isReturning={isReturning}
        onSubmitReturn={handleProcessReturn}
      />

      <ConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title="Batalkan Transaksi Peminjaman?"
        description={
          selectedLoan
            ? `Transaksi untuk buku "${selectedLoan.bookTitle}" (${selectedLoan.copyCode}) oleh ${selectedLoan.studentName} akan dihapus dan status eksemplar dikembalikan menjadi AVAILABLE.`
            : ""
        }
        confirmLabel="Ya, Batalkan Transaksi"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
      />

      <LoanBarcodeScannerDialog
        open={isScannerOpen}
        onOpenChange={setIsScannerOpen}
        onSearchNIS={(scannedCode) => {
          handleFilterChange({ search: scannedCode });
        }}
        onOpenCreate={handleOpenCreate}
      />
    </div>
  );
}
