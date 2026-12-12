"use client";

import { useState, useMemo, useCallback, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  DEFAULT_CIRCULATION_SETTINGS,
  addDaysToYmd,
  getJakartaTodayYmd,
} from "@/lib/circulation/circulation-utils";
import {
  cancelLoanExtensionAction,
  deleteLoanExtensionHistoryAction,
  extendLoanAction,
  getLoanExtensionDetailAction,
  getLoanExtensionsPageDataAction,
  updateLoanExtensionReasonAction,
} from "../actions/loan-extensions.actions";
import type {
  ExtensionCandidateItem,
  ExtensionFilterState,
  ExtensionHistoryDetail,
  ExtensionHistoryItem,
  ExtensionModalState,
  ExtensionModalType,
  ExtensionStatsSummary,
  LoanExtensionsPageData,
} from "../types/loan-extensions.types";

const EMPTY_STATS: ExtensionStatsSummary = {
  extensionsTodayCount: 0,
  activeBorrowedCount: 0,
  approachingDueCount: 0,
  eligibleCount: 0,
  maxedCount: 0,
};

export function useLoanExtensions(initialData?: LoanExtensionsPageData | null) {
  const router = useRouter();

  const [rows, setRows] = useState<ExtensionCandidateItem[]>(
    initialData?.candidates ?? []
  );
  const [hist, setHist] = useState<ExtensionHistoryItem[]>(
    initialData?.history ?? []
  );
  const [stats, setStats] = useState<ExtensionStatsSummary>(
    initialData?.stats ?? EMPTY_STATS
  );
  const [settings, setSettings] = useState(
    initialData?.settings ?? DEFAULT_CIRCULATION_SETTINGS
  );

  const [selId, setSelId] = useState<string>(
    initialData?.candidates?.find((c) => c.canExtend)?.id ??
      initialData?.candidates?.[0]?.id ??
      ""
  );

  const [filters, setFilters] = useState<ExtensionFilterState>({
    search: "",
    kuota: "all",
    tab: "all",
  });

  const [modal, setModal] = useState<ExtensionModalState>({
    type: null,
    id: null,
  });

  const [selectedHistory, setSelectedHistory] =
    useState<ExtensionHistoryItem | null>(null);
  const [historyDetail, setHistoryDetail] =
    useState<ExtensionHistoryDetail | null>(null);
  const [isLoadingHistoryDetail, setIsLoadingHistoryDetail] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  const [isExtending, startExtendTransition] = useTransition();
  const [isUpdatingHistory, startUpdateHistoryTransition] = useTransition();
  const [isCancellingHistory, startCancelHistoryTransition] = useTransition();
  const [isDeletingHistory, startDeleteHistoryTransition] = useTransition();

  const applyPageData = useCallback((data: LoanExtensionsPageData) => {
    setRows(data.candidates);
    setHist(data.history);
    setStats(data.stats);
    setSettings(data.settings);
    setSelId((prev) => {
      if (prev && data.candidates.some((c) => c.id === prev)) return prev;
      return (
        data.candidates.find((c) => c.canExtend)?.id ??
        data.candidates[0]?.id ??
        ""
      );
    });
  }, []);

  const refreshData = useCallback(async () => {
    const res = await getLoanExtensionsPageDataAction();
    if (res.success && res.data) {
      applyPageData(res.data);
    }
    router.refresh();
  }, [applyPageData, router]);

  useEffect(() => {
    if (!initialData) {
      getLoanExtensionsPageDataAction().then((res) => {
        if (res.success && res.data) {
          applyPageData(res.data);
        }
      });
    }
  }, [initialData, applyPageData]);

  const selectedCandidate = useMemo(() => {
    return rows.find((r) => r.id === selId) ?? rows[0] ?? null;
  }, [rows, selId]);

  const modalCandidate = useMemo(() => {
    if (!modal.id) return null;
    return rows.find((r) => r.id === modal.id) ?? null;
  }, [rows, modal.id]);

  const handleFilterChange = useCallback(
    (newFilters: Partial<ExtensionFilterState>) => {
      setFilters((prev) => ({ ...prev, ...newFilters }));
    },
    []
  );

  const handleResetFilters = useCallback(() => {
    setFilters({
      search: "",
      kuota: "all",
      tab: "all",
    });
    toast.info("Filter perpanjangan telah direset.");
  }, []);

  const filteredRows = useMemo(() => {
    const todayYmd = getJakartaTodayYmd();
    const approachingLimitYmd = addDaysToYmd(todayYmd, 2);

    return rows.filter((r) => {
      if (filters.tab === "eligible" && !r.canExtend) return false;
      if (filters.tab === "approaching" && r.tempoYmd > approachingLimitYmd)
        return false;
      if (filters.tab === "maxed" && r.used < r.maxExtensions) return false;

      if (filters.kuota === "sisa" && r.used >= r.maxExtensions) return false;
      if (filters.kuota === "max" && r.used < r.maxExtensions) return false;

      const s = filters.search.toLowerCase().trim();
      if (s) {
        const match =
          r.nama.toLowerCase().includes(s) ||
          r.judul.toLowerCase().includes(s) ||
          r.kode.toLowerCase().includes(s) ||
          r.nis.toLowerCase().includes(s) ||
          r.transactionCode.toLowerCase().includes(s);
        if (!match) return false;
      }

      return true;
    });
  }, [rows, filters]);

  const openModal = useCallback((type: ExtensionModalType, id: string) => {
    setModal({ type, id });
  }, []);

  const closeModal = useCallback(() => {
    setModal({ type: null, id: null });
    setSelectedHistory(null);
    setHistoryDetail(null);
  }, []);

  const openHistoryDetail = useCallback((item: ExtensionHistoryItem) => {
    setSelectedHistory(item);
    setHistoryDetail(null);
    setModal({ type: "historyDetail", id: item.id });
    setIsLoadingHistoryDetail(true);
    getLoanExtensionDetailAction(item.id).then((res) => {
      setIsLoadingHistoryDetail(false);
      if (!res.success || !res.data) {
        toast.error(res.error || "Gagal memuat detail perpanjangan.");
        setModal({ type: null, id: null });
        return;
      }
      setHistoryDetail(res.data);
    });
  }, []);

  const openEditHistory = useCallback((item: ExtensionHistoryItem) => {
    setSelectedHistory(item);
    setModal({ type: "editHistory", id: item.id });
  }, []);

  const openCancelHistory = useCallback((item: ExtensionHistoryItem) => {
    setSelectedHistory(item);
    setModal({ type: "cancelHistory", id: item.id });
  }, []);

  const openDeleteHistory = useCallback((item: ExtensionHistoryItem) => {
    setSelectedHistory(item);
    setModal({ type: "deleteHistory", id: item.id });
  }, []);

  // Create Extension (DB)
  const applyExtension = useCallback(
    (
      candidate: ExtensionCandidateItem,
      days: number,
      reason?: string,
      printSlip = true
    ) => {
      startExtendTransition(async () => {
        const res = await extendLoanAction({
          loanTransactionDetailId: candidate.id,
          extensionDays: days,
          reason,
        });

        if (!res.success) {
          toast.error(res.error || "Gagal memproses perpanjangan buku.");
          return;
        }

        toast.success(res.message);
        closeModal();
        await refreshData();

        if (printSlip) {
          toast.info("Slip bukti perpanjangan siap dicetak.", {
            description: `${candidate.nama} — ${candidate.kode}`,
          });
        }
      });
    },
    [closeModal, refreshData]
  );

  // Update Extension Reason (DB)
  const handleUpdateHistoryReason = useCallback(
    (id: string, reason: string) => {
      startUpdateHistoryTransition(async () => {
        const res = await updateLoanExtensionReasonAction({ id, reason });
        if (!res.success) {
          toast.error(res.error || "Gagal memperbarui catatan.");
          return;
        }

        toast.success(res.message);
        closeModal();
        await refreshData();
      });
    },
    [closeModal, refreshData]
  );

  // Delete / Cancel Latest Extension (DB)
  const handleConfirmCancelHistory = useCallback(() => {
    if (!selectedHistory) return;

    startCancelHistoryTransition(async () => {
      const res = await cancelLoanExtensionAction(selectedHistory.id);
      if (!res.success) {
        toast.error(res.error || "Gagal membatalkan perpanjangan.");
        return;
      }

      toast.success(res.message);
      closeModal();
      await refreshData();
    });
  }, [selectedHistory, closeModal, refreshData]);

  // Delete Completed Loan Extension History (DB)
  const handleConfirmDeleteHistory = useCallback(() => {
    if (!selectedHistory) return;

    startDeleteHistoryTransition(async () => {
      const res = await deleteLoanExtensionHistoryAction(selectedHistory.id);
      if (!res.success) {
        toast.error(res.error || "Gagal menghapus histori perpanjangan.");
        return;
      }

      toast.success(res.message);
      closeModal();
      await refreshData();
    });
  }, [selectedHistory, closeModal, refreshData]);

  return {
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
  };
}
