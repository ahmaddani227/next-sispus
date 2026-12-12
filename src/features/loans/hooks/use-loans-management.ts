"use client";

import { useState, useMemo, useCallback, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { MetricCardProps } from "@/components/shared/metric-cards";
import { DEFAULT_CIRCULATION_SETTINGS } from "@/lib/circulation/circulation-utils";
import {
  createLoanAction,
  createQuickStudentAction,
  deleteLoanDetailAction,
  getLoansPageDataAction,
  returnLoanDetailAction,
  updateLoanDetailAction,
} from "../actions/loans.actions";
import type {
  BookCopyCandidate,
  ClassOption,
  LoanEditData,
  LoanFilterState,
  LoanFormData,
  LoanItem,
  LoanReturnData,
  LoansPageData,
  LoansStatsSummary,
  QuickStudentInput,
  StudentCandidate,
} from "../types/loans.types";

const EMPTY_STATS: LoansStatsSummary = {
  todayLoansCount: 0,
  todayTransactionsCount: 0,
  activeBorrowedCount: 0,
  activeBorrowersCount: 0,
  dueThisWeekCount: 0,
  dueTodayOrOverdueCount: 0,
  complianceRateLabel: "100.0%",
  overdueCount: 0,
};

export function useLoansManagement(
  initialData?: LoansPageData | null,
  initialTrigger = 0
) {
  const router = useRouter();

  const [loans, setLoans] = useState<LoanItem[]>(initialData?.loans ?? []);
  const [students, setStudents] = useState<StudentCandidate[]>(
    initialData?.students ?? []
  );
  const [availableCopies, setAvailableCopies] = useState<BookCopyCandidate[]>(
    initialData?.availableCopies ?? []
  );
  const [classes, setClasses] = useState<ClassOption[]>(
    initialData?.classes ?? []
  );
  const [settings, setSettings] = useState(
    initialData?.settings ?? DEFAULT_CIRCULATION_SETTINGS
  );
  const [statsSummary, setStatsSummary] = useState<LoansStatsSummary>(
    initialData?.stats ?? EMPTY_STATS
  );

  const [page, setPage] = useState<number>(1);
  const pageSize = 8;

  const [filters, setFilters] = useState<LoanFilterState>({
    search: "",
    classId: "all",
    status: "BORROWED",
    duePeriod: "all",
  });

  // Modal states
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(initialTrigger > 0);
  const [isDetailOpen, setIsDetailOpen] = useState<boolean>(false);
  const [isEditOpen, setIsEditOpen] = useState<boolean>(false);
  const [isReturnOpen, setIsReturnOpen] = useState<boolean>(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState<boolean>(false);
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);
  const [selectedLoan, setSelectedLoan] = useState<LoanItem | null>(
    initialData?.loans?.[0] ?? null
  );

  // Loading transitions
  const [isSaving, startSaveTransition] = useTransition();
  const [isUpdating, startUpdateTransition] = useTransition();
  const [isReturning, startReturnTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();
  const [isCreatingStudent, startStudentTransition] = useTransition();

  const applyPageData = useCallback((data: LoansPageData) => {
    setLoans(data.loans);
    setStudents(data.students);
    setAvailableCopies(data.availableCopies);
    setClasses(data.classes);
    setSettings(data.settings);
    setStatsSummary(data.stats);
  }, []);

  const refreshData = useCallback(async () => {
    const res = await getLoansPageDataAction();
    if (res.success && res.data) {
      applyPageData(res.data);
    }
    router.refresh();
  }, [applyPageData, router]);

  useEffect(() => {
    if (!initialData) {
      getLoansPageDataAction().then((res) => {
        if (res.success && res.data) {
          applyPageData(res.data);
        }
      });
    }
  }, [initialData, applyPageData]);

  // MetricCards mapped from real DB counts
  const stats = useMemo<MetricCardProps[]>(() => {
    return [
      {
        id: "today-loans",
        title: "Peminjaman Hari Ini",
        value: String(statsSummary.todayLoansCount),
        unit: "Eksemplar",
        badgeText: `${statsSummary.todayTransactionsCount} Transaksi`,
        badgeVariant: "emerald",
        description: "Sirkulasi tercatat hari ini (WIB)",
        iconName: "book-open",
        highlightColor: "text-emerald-700 dark:text-emerald-400",
      },
      {
        id: "active-loans",
        title: "Buku Sedang Dipinjam",
        value: String(statsSummary.activeBorrowedCount),
        unit: "Eksemplar",
        badgeText: `${availableCopies.length} Siap Pinjam`,
        badgeVariant: "info",
        description: `Beredar di ${statsSummary.activeBorrowersCount} peminjam aktif`,
        iconName: "layers",
        highlightColor: "text-blue-700 dark:text-blue-400",
        unitColor: "text-blue-600 dark:text-blue-400",
      },
      {
        id: "overdue-warning",
        title: "Jatuh Tempo ≤ 7 Hari",
        value: String(statsSummary.dueThisWeekCount),
        unit: "Buku",
        badgeText:
          statsSummary.dueTodayOrOverdueCount > 0
            ? `${statsSummary.dueTodayOrOverdueCount} Tempo/Lewat`
            : "Terkendali",
        badgeVariant: statsSummary.dueTodayOrOverdueCount > 0 ? "danger" : "warning",
        description:
          statsSummary.overdueCount > 0
            ? `${statsSummary.overdueCount} buku sudah melewati jatuh tempo`
            : "Pantau batas tanggal kembali siswa",
        iconName: "clock",
        highlightColor: "text-amber-700 dark:text-amber-400",
      },
      {
        id: "compliance-rate",
        title: "Kepatuhan Sirkulasi",
        value: statsSummary.complianceRateLabel,
        unit: "",
        badgeText: `Maks ${settings.MAX_ACTIVE_LOANS} Buku / Siswa`,
        badgeVariant: "success",
        description: `Durasi standar ${settings.DEFAULT_LOAN_DAYS} hari kalender`,
        iconName: "check-circle",
        highlightColor: "text-emerald-700 dark:text-emerald-400",
      },
    ];
  }, [statsSummary, availableCopies.length, settings]);

  // Filter Handlers
  const handleFilterChange = useCallback(
    (newFilters: Partial<LoanFilterState>) => {
      setFilters((prev) => ({ ...prev, ...newFilters }));
      setPage(1);
    },
    []
  );

  const handleResetFilter = useCallback(() => {
    setFilters({
      search: "",
      classId: "all",
      status: "BORROWED",
      duePeriod: "all",
    });
    setPage(1);
    toast.info("Filter peminjaman telah direset.");
  }, []);

  // Filtered rows
  const filteredLoans = useMemo(() => {
    const q = filters.search.toLowerCase().trim();

    return loans.filter((row) => {
      if (q) {
        const matchText =
          row.studentName.toLowerCase().includes(q) ||
          row.studentNis.toLowerCase().includes(q) ||
          row.bookTitle.toLowerCase().includes(q) ||
          row.copyCode.toLowerCase().includes(q) ||
          row.transactionCode.toLowerCase().includes(q);
        if (!matchText) return false;
      }

      if (filters.classId !== "all") {
        if (row.studentClass !== filters.classId) return false;
      }

      if (filters.status !== "ALL") {
        if (filters.status === "BORROWED" && row.status !== "BORROWED") return false;
        if (filters.status === "RETURNED" && row.status !== "RETURNED") return false;
        if (
          filters.status === "PROBLEM" &&
          row.status !== "DAMAGED" &&
          row.status !== "LOST"
        ) {
          return false;
        }
      }

      if (filters.duePeriod !== "all") {
        if (row.status !== "BORROWED") return false;
        if (filters.duePeriod === "today" && row.remainingDays !== 0) return false;
        if (filters.duePeriod === "overdue" && row.remainingDays >= 0) return false;
        if (
          filters.duePeriod === "week" &&
          (row.remainingDays < 0 || row.remainingDays > 7)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [loans, filters]);

  const totalItems = filteredLoans.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);

  const paginatedLoans = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return filteredLoans.slice(startIndex, startIndex + pageSize);
  }, [filteredLoans, safePage, pageSize]);

  // Modal openers
  const handleOpenCreate = useCallback(() => setIsCreateOpen(true), []);

  const handleOpenDetail = useCallback((item: LoanItem) => {
    setSelectedLoan(item);
    setIsDetailOpen(true);
  }, []);

  const handleOpenEdit = useCallback((item: LoanItem) => {
    setSelectedLoan(item);
    setIsEditOpen(true);
  }, []);

  const handleOpenReturn = useCallback((item: LoanItem) => {
    setSelectedLoan(item);
    setIsReturnOpen(true);
  }, []);

  const handleOpenDelete = useCallback((item: LoanItem) => {
    setSelectedLoan(item);
    setIsDeleteOpen(true);
  }, []);

  // CRUD Actions
  const handleCreateLoan = useCallback(
    (formData: LoanFormData) => {
      startSaveTransition(async () => {
        const res = await createLoanAction(formData);
        if (!res.success) {
          toast.error(res.error || "Gagal menyimpan transaksi peminjaman.");
          return;
        }

        toast.success(res.message);
        setIsCreateOpen(false);
        await refreshData();
      });
    },
    [refreshData]
  );

  const handleUpdateLoan = useCallback(
    (editData: LoanEditData) => {
      startUpdateTransition(async () => {
        const res = await updateLoanDetailAction(editData);
        if (!res.success) {
          toast.error(res.error || "Gagal memperbarui transaksi peminjaman.");
          return;
        }

        toast.success(res.message);
        setIsEditOpen(false);
        await refreshData();
      });
    },
    [refreshData]
  );

  const handleProcessReturn = useCallback(
    (returnData: LoanReturnData) => {
      startReturnTransition(async () => {
        const res = await returnLoanDetailAction(returnData);
        if (!res.success) {
          toast.error(res.error || "Gagal memproses pengembalian buku.");
          return;
        }

        toast.success(res.message);
        setIsReturnOpen(false);
        await refreshData();
      });
    },
    [refreshData]
  );

  const handleConfirmDelete = useCallback(() => {
    if (!selectedLoan) return;

    startDeleteTransition(async () => {
      const res = await deleteLoanDetailAction(selectedLoan.id);
      if (!res.success) {
        toast.error(res.error || "Gagal membatalkan transaksi peminjaman.");
        return;
      }

      toast.success(res.message);
      setIsDeleteOpen(false);
      setSelectedLoan(null);
      await refreshData();
    });
  }, [selectedLoan, refreshData]);

  const handleQuickCreateStudent = useCallback(
    async (
      input: QuickStudentInput
    ): Promise<{ id: string; nis: string; fullName: string } | null> => {
      return new Promise((resolve) => {
        startStudentTransition(async () => {
          const res = await createQuickStudentAction(input);
          if (!res.success || !res.data) {
            toast.error(res.error || "Gagal mendaftarkan siswa.");
            resolve(null);
            return;
          }
          toast.success(res.message);
          await refreshData();
          resolve(res.data);
        });
      });
    },
    [refreshData]
  );

  const handlePrintSlip = useCallback((loan: LoanItem) => {
    toast.success("Memproses cetak slip bukti pinjam...", {
      description: `${loan.transactionCode} — ${loan.studentName} (${loan.copyCode})`,
    });
  }, []);

  return {
    loans,
    students,
    availableCopies,
    classes,
    settings,
    stats,
    filters,
    filteredLoans,
    paginatedLoans,
    page: safePage,
    pageSize,
    totalItems,
    totalPages,
    setPage,
    handleFilterChange,
    handleResetFilter,
    // Dialog states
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
    // Loading flags
    isSaving,
    isUpdating,
    isReturning,
    isDeleting,
    isCreatingStudent,
    // Handlers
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
  };
}
