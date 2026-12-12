"use client";

import { BookOpen, RotateCw } from "lucide-react";
import { HeaderBanner } from "@/components/shared/header-banner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { BarcodeScannerDialog } from "@/components/shared/barcode-scanner-dialog";
import { Button } from "@/components/ui/button";
import { formatIndonesianYmd } from "@/lib/circulation/circulation-utils";
import { ExtensionStatsCards } from "./extension-stats-cards";
import { SelectedBookBanner } from "./selected-book-banner";
import { ExtensionFilterBar } from "./extension-filter-bar";
import { ExtensionCandidatesTable } from "./extension-candidates-table";
import { ExtensionHistoryTable } from "./extension-history-table";
import { ExtensionDetailDialog } from "./extension-detail-dialog";
import { ExtensionConfirmDialog } from "./extension-confirm-dialog";
import { ExtensionFormDialog } from "./extension-form-dialog";
import { ExtensionHistoryEditDialog } from "./extension-history-edit-dialog";
import { ExtensionHistoryDetailDialog } from "./extension-history-detail-dialog";
import { useLoanExtensions } from "../hooks/use-loan-extensions";
import type { LoanExtensionsPageData } from "../types/loan-extensions.types";

interface LoanExtensionsManagementProps {
  initialData?: LoanExtensionsPageData | null;
}

export function LoanExtensionsManagement({
  initialData = null,
}: LoanExtensionsManagementProps) {
  const {
    rows,
    hist,
    stats,
    settings,
    selId,
    setSelId,
    selectedCandidate,
    filters,
    filteredRows,
    modal,
    modalCandidate,
    selectedHistory,
    historyDetail,
    isLoadingHistoryDetail,
    isScannerOpen,
    setIsScannerOpen,
    isExtending,
    isUpdatingHistory,
    isCancellingHistory,
    isDeletingHistory,
    handleFilterChange,
    handleResetFilters,
    openModal,
    closeModal,
    openHistoryDetail,
    openEditHistory,
    openCancelHistory,
    openDeleteHistory,
    applyExtension,
    handleUpdateHistoryReason,
    handleConfirmCancelHistory,
    handleConfirmDeleteHistory,
  } = useLoanExtensions(initialData);

  return (
    <div className="space-y-6">
      <HeaderBanner
        title="Perpanjangan Masa Peminjaman Buku"
        description={`Kelola perpanjangan masa pinjam per eksemplar buku (maksimal ${settings.MAX_LOAN_EXTENSIONS}×, default +${settings.DEFAULT_EXTENSION_DAYS} hari) sesuai konfigurasi sistem perpustakaan.`}
        actions={
          selectedCandidate && selectedCandidate.canExtend ? (
            <Button
              type="button"
              onClick={() => openModal("form", selectedCandidate.id)}
              className="gap-2 bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-800 text-white font-bold text-xs h-9 px-4 shadow-xs cursor-pointer"
            >
              <RotateCw className="w-4 h-4 text-emerald-200" />
              <span>Perpanjang Eksemplar Terpilih</span>
            </Button>
          ) : null
        }
      />

      <section aria-labelledby="ext-stats-heading" className="flex flex-col">
        <h2 id="ext-stats-heading" className="sr-only">
          Statistik Perpanjangan Peminjaman Buku
        </h2>
        <ExtensionStatsCards stats={stats} settings={settings} />
      </section>

      <section aria-labelledby="ext-picked-heading">
        <h2 id="ext-picked-heading" className="sr-only">
          Banner Eksemplar Terpilih
        </h2>
        <SelectedBookBanner
          selected={selectedCandidate}
          onOpenForm={(id) => openModal("form", id)}
        />
      </section>

      <section aria-labelledby="ext-filter-heading">
        <h2 id="ext-filter-heading" className="sr-only">
          Filter dan Pencarian Eksemplar
        </h2>
        <ExtensionFilterBar
          filters={filters}
          stats={stats}
          totalCandidates={rows.length}
          onFilterChange={handleFilterChange}
          onResetFilter={handleResetFilters}
          onOpenScanner={() => setIsScannerOpen(true)}
        />
      </section>

      <section aria-labelledby="ext-table-heading">
        <h2 id="ext-table-heading" className="sr-only">
          Daftar Koleksi Dipinjam
        </h2>
        <ExtensionCandidatesTable
          candidates={filteredRows}
          selectedId={selId}
          totalAll={rows.length}
          settings={settings}
          onSelectCandidate={setSelId}
          onOpenModal={openModal}
          onResetFilter={handleResetFilters}
        />
      </section>

      <section aria-labelledby="ext-history-heading">
        <h2 id="ext-history-heading" className="sr-only">
          Histori Perpanjangan Tercatat
        </h2>
        <ExtensionHistoryTable
          history={hist}
          onViewHistoryDetail={openHistoryDetail}
          onEditHistory={openEditHistory}
          onCancelHistory={openCancelHistory}
          onDeleteHistory={openDeleteHistory}
        />
      </section>

      <ExtensionDetailDialog
        open={modal.type === "detail"}
        onOpenChange={(open) => !open && closeModal()}
        candidate={modalCandidate}
        settings={settings}
        isExtending={isExtending}
        onExtendNow={(candidate, days) =>
          applyExtension(candidate, days, undefined, true)
        }
        onOpenNextForm={(id) => openModal("form", id)}
      />

      <ExtensionConfirmDialog
        open={modal.type === "confirm"}
        onOpenChange={(open) => !open && closeModal()}
        candidate={modalCandidate}
        settings={settings}
        isExtending={isExtending}
        onConfirm={(candidate, days, reason, slip) =>
          applyExtension(candidate, days, reason, slip)
        }
      />

      <ExtensionFormDialog
        open={modal.type === "form"}
        onOpenChange={(open) => !open && closeModal()}
        candidate={modalCandidate}
        settings={settings}
        isExtending={isExtending}
        onSave={(candidate, days, reason, slip) =>
          applyExtension(candidate, days, reason, slip)
        }
      />

      <ExtensionHistoryDetailDialog
        open={modal.type === "historyDetail"}
        onOpenChange={(open) => !open && closeModal()}
        detail={historyDetail}
        isLoading={isLoadingHistoryDetail}
      />

      <ExtensionHistoryEditDialog
        open={modal.type === "editHistory"}
        onOpenChange={(open) => !open && closeModal()}
        item={selectedHistory}
        isUpdating={isUpdatingHistory}
        onSave={handleUpdateHistoryReason}
      />

      <ConfirmDialog
        open={modal.type === "cancelHistory"}
        onOpenChange={(open) => !open && closeModal()}
        title="Batalkan Perpanjangan Terakhir?"
        description={
          selectedHistory
            ? `Perpanjangan buku "${selectedHistory.judul}" (${selectedHistory.kode}) oleh ${selectedHistory.nama} akan dibatalkan dan jatuh tempo dikembalikan ke ${formatIndonesianYmd(
                selectedHistory.lamaYmd,
                false
              )}.`
            : ""
        }
        confirmLabel="Ya, Batalkan Perpanjangan"
        variant="danger"
        isLoading={isCancellingHistory}
        onConfirm={handleConfirmCancelHistory}
      />

      <ConfirmDialog
        open={modal.type === "deleteHistory"}
        onOpenChange={(open) => !open && closeModal()}
        title="Hapus Histori Perpanjangan?"
        description={
          selectedHistory
            ? `Data histori perpanjangan buku "${selectedHistory.judul}" (${selectedHistory.kode}) oleh ${selectedHistory.nama} akan dihapus permanen dari database.`
            : ""
        }
        confirmLabel="Hapus Histori"
        variant="danger"
        isLoading={isDeletingHistory}
        onConfirm={handleConfirmDeleteHistory}
      />

      <BarcodeScannerDialog
        open={isScannerOpen}
        onOpenChange={setIsScannerOpen}
        title="Pindai Barcode Buku / Kartu Siswa"
        description="Gunakan pemindai barcode USB atau ketik kode eksemplar fisik secara manual."
        inputLabel="Kode Barcode Eksemplar atau NIS/NIP"
        placeholder="Contoh: BK-BHS-0012 atau 0098412911..."
        helperText="Arahkan scanner USB ke label barcode pada halaman depan buku fisik atau kartu anggota."
        quickCodeIcon={<BookOpen className="w-3.5 h-3.5 text-emerald-600" />}
        quickCodes={["BC-0211-02", "BC-0098-02", "202407018", "202407029"]}
        successDescription="Menampilkan data eksemplar terkait perpanjangan."
        submitLabel="Cari Eksemplar"
        onScan={(code) => {
          handleFilterChange({ search: code });
        }}
      />
    </div>
  );
}
