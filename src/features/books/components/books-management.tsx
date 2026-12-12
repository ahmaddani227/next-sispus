"use client";

import { MetricCards } from "@/components/shared/metric-cards";
import { BookFilterBar } from "./book-filter-bar";
import { BooksTable } from "./books-table";
import { BookFormDialog } from "./book-form-dialog";
import { BookCopiesDialog } from "./book-copies-dialog";
import { BookImportDialog } from "./book-import-dialog";
import { BookStatusDialog } from "./book-status-dialog";
import { useBooksManagement } from "../hooks/use-books-management";

export function BooksManagement() {
  const {
    books, total, page, totalPages, pageSize, setPage,
    isLoading, error, refetch,
    filters,
    shelfOptions,
    metricItems,
    isFormOpen,
    setIsFormOpen,
    editingBook,
    isCopiesOpen,
    setIsCopiesOpen,
    selectedBookForCopies,
    isImportOpen,
    setIsImportOpen,
    isStatusDialogOpen,
    setIsStatusDialogOpen,
    targetStatusBook,
    handleFilterChange,
    handleResetFilter,
    handleOpenCreateModal,
    handleEditBook,
    handleOpenCopies,
    handleToggleStatusClick,
    handleConfirmStatusChange,
    handleSaveBook,
  } = useBooksManagement();

  return (
    <div className="space-y-6">
      <section aria-labelledby="stat-inventory-heading" className="flex flex-col">
        <h2 id="stat-inventory-heading" className="sr-only">
          Ringkasan Statistik Inventaris Buku
        </h2>
        <MetricCards items={metricItems} columns={4} />
      </section>

      {/* Filter & Search */}
      <section aria-labelledby="filter-heading">
        <h2 id="filter-heading" className="sr-only">
          Filter dan Pencarian Buku
        </h2>
        <BookFilterBar
          filters={filters}
          shelfOptions={shelfOptions}
          onFilterChange={handleFilterChange}
          onResetFilter={handleResetFilter}
          onOpenImportModal={() => setIsImportOpen(true)}
          onOpenCreateModal={handleOpenCreateModal}
        />
      </section>

      {/* Tabel Daftar Buku */}
      <section aria-labelledby="table-heading">
        <h2 id="table-heading" className="sr-only">
          Daftar Buku dan Eksemplar
        </h2>
        <BooksTable
          books={books}
          total={total}
          page={page}
          pageSize={pageSize}
          totalPages={totalPages}
          isLoading={isLoading}
          error={error}
          onPageChange={setPage}
          onRetry={() => refetch()}
          onEdit={handleEditBook}
          onOpenCopies={handleOpenCopies}
          onToggleStatus={handleToggleStatusClick}
          onResetFilter={handleResetFilter}
        />
      </section>

      {/* Modal Form Tambah/Edit Buku */}
      <BookFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        bookToEdit={editingBook}
        shelfOptions={shelfOptions}
        onSave={handleSaveBook}
      />

      {/* Modal Manajemen Eksemplar Fisik */}
      <BookCopiesDialog
        open={isCopiesOpen}
        onOpenChange={setIsCopiesOpen}
        book={selectedBookForCopies}
      />

      {/* Modal Fitur Import Excel/CSV */}
      <BookImportDialog
        open={isImportOpen}
        onOpenChange={setIsImportOpen}
      />

      {/* Modal Konfirmasi Status Aktivasi / Deaktivasi */}
      <BookStatusDialog
        open={isStatusDialogOpen}
        onOpenChange={setIsStatusDialogOpen}
        book={targetStatusBook}
        onConfirm={handleConfirmStatusChange}
      />
    </div>
  );
}
