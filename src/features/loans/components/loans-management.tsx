"use client";

import { Plus, UserCheck } from "lucide-react";
import { HeaderBanner } from "@/components/shared/header-banner";
import { MetricCards } from "@/components/shared/metric-cards";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { BarcodeScannerDialog } from "@/components/shared/barcode-scanner-dialog";
import { Button } from "@/components/ui/button";
import { LoansFilterBar } from "./loans-filter-bar";
import { LoansTable } from "./loans-table";
import { LoanCreateDialog } from "./loan-create-dialog";
import { LoanDetailDialog } from "./loan-detail-dialog";
import { LoanEditDialog } from "./loan-edit-dialog";
import { useLoansManagement } from "../hooks/use-loans-management";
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
    isDeleteOpen,
    setIsDeleteOpen,
    isScannerOpen,
    setIsScannerOpen,
    selectedLoan,
    isSaving,
    isUpdating,
    isDeleting,
    isCreatingStudent,
    handleOpenCreate,
    handleOpenDetail,
    handleOpenEdit,
    handleOpenDelete,
    handleCreateLoan,
    handleUpdateLoan,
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
      />

      <LoanEditDialog
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        loan={selectedLoan}
        availableCopies={availableCopies}
        isUpdating={isUpdating}
        onSave={handleUpdateLoan}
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

      <BarcodeScannerDialog
        open={isScannerOpen}
        onOpenChange={setIsScannerOpen}
        title="Pindai Kartu Siswa / Barcode Buku"
        description="Gunakan pemindai barcode USB atau ketik NIS siswa secara manual."
        inputLabel="Nomor Induk Siswa (NIS) atau Kode Eksemplar"
        placeholder="Contoh: 202407001 atau BC-0182-03..."
        helperText="Arahkan laser scanner USB ke barcode kartu pelajar siswa atau ketik langsung dengan keyboard."
        quickCodeIcon={<UserCheck className="w-3.5 h-3.5 text-emerald-600" />}
        quickCodes={["202407001", "202405014", "COPY-001", "BC-0211-02"]}
        successDescription="Menampilkan data transaksi sirkulasi terkait."
        submitLabel="Cari / Terapkan Barcode"
        onScan={(scannedCode) => {
          handleFilterChange({ search: scannedCode });
        }}
        footerAction={
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setIsScannerOpen(false);
              handleOpenCreate();
            }}
            className="text-xs bg-emerald-800 hover:bg-emerald-900 text-white font-bold gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Buat Peminjaman Baru</span>
          </Button>
        }
      />
    </div>
  );
}
