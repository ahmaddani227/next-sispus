"use client";

import { useState, useCallback, useMemo } from "react";
import { toast } from "sonner";
import type { MetricCardProps } from "@/components/shared/metric-cards";
import { useDebounce } from "@/hooks/use-debounce";
import { useShelves } from "@/features/shelves/hooks/use-shelves";
import { BookItem, BookFilterState, BookFormData, ShelfOption, toBookItem } from "../types/books.types";
import { useBooks, useBookStats, useCreateBook, useSetBookActive, useUpdateBook } from "./use-books";
import { fmtPct } from "../utils/format";

export const BOOKS_PAGE_SIZE = 10;
const INITIAL_FILTERS: BookFilterState = { search: "", status: "all", shelf: "all" };

/**
 * State & aksi halaman Data Buku. Semua data dibaca/ditulis ke database lewat API
 * (react-query), sehingga tetap tersimpan setelah halaman di-refresh.
 */
export function useBooksManagement() {
  const [filters, setFilters] = useState<BookFilterState>(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const search = useDebounce(filters.search, 300);

  const booksQuery = useBooks({
    q: search || undefined,
    status: filters.status,
    shelfId: filters.shelf === "all" ? undefined : filters.shelf,
    page,
    pageSize: BOOKS_PAGE_SIZE,
  });
  const statsQuery = useBookStats();
  const shelvesQuery = useShelves();

  const createBook = useCreateBook();
  const updateBook = useUpdateBook();
  const setActive = useSetBookActive();

  // Dialog states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<BookItem | null>(null);
  const [isCopiesOpen, setIsCopiesOpen] = useState(false);
  const [selectedBookForCopies, setSelectedBookForCopies] = useState<BookItem | null>(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [targetStatusBook, setTargetStatusBook] = useState<BookItem | null>(null);

  const books = useMemo(() => (booksQuery.data?.items ?? []).map(toBookItem), [booksQuery.data]);
  const total = booksQuery.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / BOOKS_PAGE_SIZE));

  const shelfOptions = useMemo<ShelfOption[]>(
    () => (shelvesQuery.data ?? []).map(({ id, code, name, description }) => ({ id, code, name, description })),
    [shelvesQuery.data],
  );

  const handleFilterChange = useCallback((next: Partial<BookFilterState>) => {
    setFilters((prev) => ({ ...prev, ...next }));
    setPage(1);
  }, []);

  const handleResetFilter = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setPage(1);
    toast.info("Filter pencarian buku telah direset.");
  }, []);

  const metricItems = useMemo<MetricCardProps[]>(() => {
    const s = statsQuery.data;
    const n = (v?: number) => (v ?? 0).toLocaleString("id-ID");
    return [
      {
        id: "stat-titles", title: "Total Judul Buku", value: n(s?.titles), unit: "Judul",
        badgeText: "Katalog Terdata", badgeVariant: "emerald",
        description: `${n(s?.activeTitles)} judul aktif • ${n((s?.titles ?? 0) - (s?.activeTitles ?? 0))} nonaktif`,
        iconName: "book-open",
      },
      {
        id: "stat-copies", title: "Total Eksemplar Fisik", value: n(s?.copies), unit: "Eks",
        badgeText: "Inventaris Tercatat", badgeVariant: "neutral",
        description: `Rusak: ${n(s?.damaged)} • Hilang: ${n(s?.lost)}`, iconName: "layers",
      },
      {
        id: "stat-available", title: "Tersedia di Rak", value: n(s?.available), unit: "Eks",
        badgeText: `${fmtPct(s?.available, s?.copies)}% Siap`, badgeVariant: "emerald",
        description: "Siap Dipinjam Siswa & Guru", iconName: "check-circle",
        highlightColor: "text-emerald-700", unitColor: "text-emerald-600",
      },
      {
        id: "stat-borrowed", title: "Sedang Dipinjam", value: n(s?.borrowed), unit: "Eks",
        badgeText: `${fmtPct(s?.borrowed, s?.copies)}% Beredar`, badgeVariant: "info",
        description: "Beredar di Siswa & Dewan Guru", iconName: "arrow-left-right",
        highlightColor: "text-blue-700", unitColor: "text-blue-600",
      },
    ];
  }, [statsQuery.data]);

  const handleOpenCreateModal = useCallback(() => {
    setEditingBook(null);
    setIsFormOpen(true);
  }, []);
  const handleEditBook = useCallback((book: BookItem) => {
    setEditingBook(book);
    setIsFormOpen(true);
  }, []);
  const handleOpenCopies = useCallback((book: BookItem) => {
    setSelectedBookForCopies(book);
    setIsCopiesOpen(true);
  }, []);
  const handleToggleStatusClick = useCallback((book: BookItem) => {
    setTargetStatusBook(book);
    setIsStatusDialogOpen(true);
  }, []);

  const handleConfirmStatusChange = useCallback(
    async (book: BookItem) => {
      await setActive.mutateAsync({ id: book.id, active: book.status !== "active" }).catch(() => undefined);
      setIsStatusDialogOpen(false);
    },
    [setActive],
  );

  /** Melempar error bila gagal agar dialog form tetap terbuka (toast ditampilkan oleh mutation). */
  const handleSaveBook = useCallback(
    async (f: BookFormData) => {
      const payload = {
        title: f.title.trim(),
        author: f.author?.trim() || null,
        edition: f.edition?.trim() || null,
        publicationYear: f.publicationYear ?? null,
        shelfId: f.shelfId || null,
      };
      if (f.id) await updateBook.mutateAsync({ id: f.id, data: payload });
      else await createBook.mutateAsync({ ...payload, initialCopies: f.initialCopies ?? 0, isActive: f.isActive ?? true });
    },
    [createBook, updateBook],
  );

  return {
    books, total, page, totalPages, pageSize: BOOKS_PAGE_SIZE, setPage,
    isLoading: booksQuery.isLoading, isFetching: booksQuery.isFetching,
    error: booksQuery.error as Error | null, refetch: booksQuery.refetch,
    filters, metricItems, shelfOptions,
    isFormOpen, setIsFormOpen, editingBook,
    isCopiesOpen, setIsCopiesOpen, selectedBookForCopies,
    isImportOpen, setIsImportOpen,
    isStatusDialogOpen, setIsStatusDialogOpen, targetStatusBook,
    handleFilterChange, handleResetFilter, handleOpenCreateModal, handleEditBook,
    handleOpenCopies, handleToggleStatusClick, handleConfirmStatusChange, handleSaveBook,
  };
}
