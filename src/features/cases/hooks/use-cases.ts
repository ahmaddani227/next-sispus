"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  deleteObligationAction,
  deleteSanctionAction,
  getCasesAction,
  resolveObligationAction,
} from "../actions/cases.actions";
import type {
  CasesData,
  CasesTab,
  ObligationItem,
  ResolveObligationValues,
  SanctionItem,
} from "../types/cases.types";

export const CASES_PAGE_SIZE = 10;

export function useCases(initialData: CasesData) {
  const router = useRouter();
  const [data, setData] = useState<CasesData>(initialData);
  const [tab, setTab] = useState<CasesTab>("obligations");
  const [searchQuery, setSearchQuery] = useState("");
  // "all" atau nilai status sesuai tab aktif
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [resolving, setResolving] = useState<ObligationItem | null>(null);
  const [deletingObligation, setDeletingObligation] = useState<ObligationItem | null>(null);
  const [deletingSanction, setDeletingSanction] = useState<SanctionItem | null>(null);
  const [isResolving, startResolveTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();

  const refresh = useCallback(async () => {
    const res = await getCasesAction();
    if (res.success && res.data) setData(res.data);
    router.refresh();
  }, [router]);

  const q = searchQuery.toLowerCase().trim();

  const filteredSanctions = useMemo(
    () =>
      data.sanctions.filter(
        (s) =>
          (statusFilter === "all" || s.status === statusFilter) &&
          (!q ||
            s.studentName.toLowerCase().includes(q) ||
            s.nis.toLowerCase().includes(q) ||
            s.bookTitle.toLowerCase().includes(q) ||
            s.copyCode.toLowerCase().includes(q))
      ),
    [data.sanctions, statusFilter, q]
  );

  const filteredObligations = useMemo(
    () =>
      data.obligations.filter(
        (o) =>
          (statusFilter === "all" || o.status === statusFilter) &&
          (!q ||
            o.studentName.toLowerCase().includes(q) ||
            o.nis.toLowerCase().includes(q) ||
            o.bookTitle.toLowerCase().includes(q) ||
            o.copyCode.toLowerCase().includes(q))
      ),
    [data.obligations, statusFilter, q]
  );

  const activeCount = tab === "sanctions" ? filteredSanctions.length : filteredObligations.length;
  const totalPages = Math.max(1, Math.ceil(activeCount / CASES_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const from = (safePage - 1) * CASES_PAGE_SIZE;
  const pagedSanctions = filteredSanctions.slice(from, from + CASES_PAGE_SIZE);
  const pagedObligations = filteredObligations.slice(from, from + CASES_PAGE_SIZE);

  const stats = useMemo(
    () => ({
      activeSanctions: data.sanctions.filter((s) => s.status === "ACTIVE").length,
      pendingObligations: data.obligations.filter((o) => o.status === "PENDING").length,
      resolvedObligations: data.obligations.filter((o) => o.status === "RESOLVED").length,
      blockedStudents: data.blockedStudentCount,
    }),
    [data]
  );

  const changeTab = useCallback((next: CasesTab) => {
    setTab(next);
    setStatusFilter("all");
    setSearchQuery("");
    setPage(1);
  }, []);

  const changeSearch = useCallback((value: string) => {
    setSearchQuery(value);
    setPage(1);
  }, []);

  const changeStatus = useCallback((value: string) => {
    setStatusFilter(value);
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setSearchQuery("");
    setStatusFilter("all");
    setPage(1);
  }, []);

  const submitResolve = useCallback(
    (values: ResolveObligationValues) => {
      if (!resolving) return;
      const obligationId = resolving.id;
      startResolveTransition(async () => {
        const res = await resolveObligationAction({ obligationId, ...values });
        if (!res.success) {
          toast.error(res.error || "Gagal menyelesaikan kewajiban.");
          return;
        }
        toast.success(res.message);
        setResolving(null);
        await refresh();
      });
    },
    [resolving, refresh]
  );

  const confirmDeleteObligation = useCallback(() => {
    if (!deletingObligation) return;
    const id = deletingObligation.id;
    startDeleteTransition(async () => {
      const res = await deleteObligationAction(id);
      if (!res.success) {
        toast.error(res.error || "Gagal menghapus data kewajiban.");
        return;
      }
      toast.success(res.message);
      setDeletingObligation(null);
      await refresh();
    });
  }, [deletingObligation, refresh]);

  const confirmDeleteSanction = useCallback(() => {
    if (!deletingSanction) return;
    const id = deletingSanction.id;
    startDeleteTransition(async () => {
      const res = await deleteSanctionAction(id);
      if (!res.success) {
        toast.error(res.error || "Gagal menghapus data skorsing.");
        return;
      }
      toast.success(res.message);
      setDeletingSanction(null);
      await refresh();
    });
  }, [deletingSanction, refresh]);

  return {
    tab,
    searchQuery,
    statusFilter,
    stats,
    activeCount,
    page: safePage,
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
  };
}
