"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  deleteTransactionHistoryAction,
  getTransactionHistoryAction,
  getTransactionHistoryDetailAction,
} from "../actions/transactions.actions";
import type {
  TransactionDisplayStatus,
  TransactionHistoryDetail,
  TransactionHistoryItem,
  TransactionHistoryPageData,
} from "../types/transactions.types";

export const TRANSACTIONS_PAGE_SIZE = 10;

export type TransactionStatusFilter = "all" | TransactionDisplayStatus;
export type TransactionLateFilter = "all" | "late" | "ontime";

export function useTransactions(initialData: TransactionHistoryPageData) {
  const [data, setData] = useState<TransactionHistoryPageData>(initialData);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<TransactionStatusFilter>("all");
  const [classFilter, setClassFilter] = useState<string>("all");
  const [lateFilter, setLateFilter] = useState<TransactionLateFilter>("all");
  const [page, setPage] = useState(1);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<TransactionHistoryDetail | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [deletingItem, setDeletingItem] = useState<TransactionHistoryItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  const refreshData = useCallback(async () => {
    const res = await getTransactionHistoryAction();
    if (res.success && res.data) {
      setData(res.data);
    }
  }, []);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return data.items.filter((item) => {
      if (statusFilter !== "all" && item.displayStatus !== statusFilter) {
        return false;
      }
      if (classFilter !== "all" && item.className !== classFilter) {
        return false;
      }
      if (lateFilter === "late" && !item.isLate) {
        return false;
      }
      if (lateFilter === "ontime" && item.isLate) {
        return false;
      }
      if (!q) return true;

      return (
        item.studentName.toLowerCase().includes(q) ||
        item.studentNis.toLowerCase().includes(q) ||
        item.bookTitle.toLowerCase().includes(q) ||
        item.copyCode.toLowerCase().includes(q) ||
        item.transactionCode.toLowerCase().includes(q) ||
        item.className.toLowerCase().includes(q)
      );
    });
  }, [data.items, searchQuery, statusFilter, classFilter, lateFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / TRANSACTIONS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pagedItems = useMemo(() => {
    const start = (safePage - 1) * TRANSACTIONS_PAGE_SIZE;
    return filteredItems.slice(start, start + TRANSACTIONS_PAGE_SIZE);
  }, [filteredItems, safePage]);

  const changeSearch = (value: string) => {
    setSearchQuery(value);
    setPage(1);
  };

  const changeStatus = (value: TransactionStatusFilter) => {
    setStatusFilter(value);
    setPage(1);
  };

  const changeClass = (value: string) => {
    setClassFilter(value);
    setPage(1);
  };

  const changeLate = (value: TransactionLateFilter) => {
    setLateFilter(value);
    setPage(1);
  };

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setClassFilter("all");
    setLateFilter("all");
    setPage(1);
  };

  const openDetail = useCallback(async (item: TransactionHistoryItem) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setSelectedDetail(null);

    try {
      const res = await getTransactionHistoryDetailAction(item.id);
      if (res.success && res.data) {
        setSelectedDetail(res.data);
      } else {
        setDetailError(res.error || "Gagal memuat detail transaksi.");
      }
    } catch {
      setDetailError("Terjadi kesalahan saat mengambil detail transaksi.");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const closeDetail = (open: boolean) => {
    setDetailOpen(open);
    if (!open) {
      setSelectedDetail(null);
      setDetailError(null);
    }
  };

  const confirmDelete = useCallback(async () => {
    if (!deletingItem) return;
    setIsDeleting(true);
    try {
      const res = await deleteTransactionHistoryAction(deletingItem.id);
      if (res.success) {
        toast.success(res.message || "Riwayat transaksi berhasil dihapus.");
        setDeletingItem(null);
        await refreshData();
      } else {
        toast.error(res.error || "Gagal menghapus riwayat transaksi.");
      }
    } catch {
      toast.error("Terjadi kesalahan saat menghapus riwayat transaksi.");
    } finally {
      setIsDeleting(false);
    }
  }, [deletingItem, refreshData]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    statusFilter !== "all" ||
    classFilter !== "all" ||
    lateFilter !== "all";

  return {
    stats: data.stats,
    classes: data.classes,
    filteredItems,
    pagedItems,
    totalCount: filteredItems.length,
    page: safePage,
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
  };
}
