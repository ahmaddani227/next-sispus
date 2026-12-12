"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  getActiveLoansAction,
  processReturnAction,
} from "../actions/returns.actions";
import type {
  ActiveLoanItem,
  ReturnFilterState,
  ReturnFormValues,
} from "../types/returns.types";

const ITEMS_PER_PAGE = 10;

export function useReturns(initialItems: ActiveLoanItem[], initialToday: string) {
  const router = useRouter();
  const [items, setItems] = useState<ActiveLoanItem[]>(initialItems);
  const [today, setToday] = useState(initialToday);
  const [filters, setFilters] = useState<ReturnFilterState>({
    searchQuery: "",
    status: "all",
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedItem, setSelectedItem] = useState<ActiveLoanItem | null>(null);
  const [isProcessing, startProcessTransition] = useTransition();

  const refreshList = useCallback(async () => {
    const res = await getActiveLoansAction();
    if (res.success && res.data) {
      setItems(res.data.items);
      setToday(res.data.today);
    }
    router.refresh();
  }, [router]);

  const filteredItems = useMemo(() => {
    const q = filters.searchQuery.toLowerCase().trim();
    return items.filter((item) => {
      const matchSearch =
        !q ||
        item.studentName.toLowerCase().includes(q) ||
        item.nis.toLowerCase().includes(q) ||
        item.bookTitle.toLowerCase().includes(q) ||
        item.copyCode.toLowerCase().includes(q);

      const matchStatus =
        filters.status === "all" ||
        (filters.status === "late" && item.lateDays > 0) ||
        (filters.status === "due-today" && item.daysLeft === 0) ||
        (filters.status === "on-time" && item.daysLeft > 0);

      return matchSearch && matchStatus;
    });
  }, [items, filters]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedItems = filteredItems.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const stats = useMemo(
    () => ({
      total: items.length,
      late: items.filter((i) => i.lateDays > 0).length,
      dueToday: items.filter((i) => i.daysLeft === 0).length,
      onTime: items.filter((i) => i.daysLeft > 0).length,
    }),
    [items]
  );

  const handleFilterChange = useCallback(
    <K extends keyof ReturnFilterState>(key: K, value: ReturnFilterState[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
      setCurrentPage(1);
    },
    []
  );

  const handleResetFilter = useCallback(() => {
    setFilters({ searchQuery: "", status: "all" });
    setCurrentPage(1);
  }, []);

  const handleSubmitReturn = useCallback(
    (values: ReturnFormValues) => {
      if (!selectedItem) return;
      const detailId = selectedItem.id;

      startProcessTransition(async () => {
        const res = await processReturnAction({ detailId, ...values });
        if (!res.success) {
          toast.error(res.error || "Gagal memproses pengembalian.");
          return;
        }
        toast.success(res.message);
        setSelectedItem(null);
        await refreshList();
      });
    },
    [selectedItem, refreshList]
  );

  return {
    today,
    filters,
    stats,
    filteredCount: filteredItems.length,
    paginatedItems,
    currentPage: safePage,
    totalPages,
    selectedItem,
    isProcessing,
    setCurrentPage,
    setSelectedItem,
    handleFilterChange,
    handleResetFilter,
    handleSubmitReturn,
  };
}
