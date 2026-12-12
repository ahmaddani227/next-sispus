import { prisma } from "@/lib/prisma";
import { syncSanctionStatuses } from "@/lib/circulation/restrictions";
import {
  dateToYmd,
  diffYmdDays,
  formatIndonesianYmd,
  getJakartaTodayYmd,
  ymdToUtcDate,
} from "@/lib/circulation/circulation-utils";
import type {
  DashboardData,
  DashboardMetricItem,
  TransactionRecord,
  TransactionStatus,
} from "../types/dashboard.types";

function formatPct(part: number, total: number): string {
  if (total <= 0) return "0%";
  const pct = (part / total) * 100;
  return `${pct % 1 === 0 ? pct.toFixed(0) : pct.toFixed(1)}%`;
}

function formatNumber(n: number): string {
  return n.toLocaleString("id-ID");
}

export async function getDashboardData(): Promise<DashboardData> {
  const todayYmd = getJakartaTodayYmd();
  const todayDate = ymdToUtcDate(todayYmd);

  await syncSanctionStatuses(prisma, todayDate);

  const [
    bookGroups,
    copyGroups,
    activeLoanTransactions,
    borrowedDetailsCount,
    overdueBorrowedCount,
    activeSanctionStudents,
    obligationGroups,
    recentDetails,
  ] = await Promise.all([
    prisma.book.groupBy({
      by: ["isActive"],
      _count: { _all: true },
    }),
    prisma.bookCopy.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.loanTransaction.count({ where: { status: "ACTIVE" } }),
    prisma.loanTransactionDetail.count({ where: { status: "BORROWED" } }),
    prisma.loanTransactionDetail.count({
      where: { status: "BORROWED", dueDate: { lt: todayDate } },
    }),
    prisma.sanction.findMany({
      where: { status: "ACTIVE", endDate: { gte: todayDate } },
      select: { studentId: true },
      distinct: ["studentId"],
    }),
    prisma.replacementObligation.groupBy({
      by: ["type"],
      where: { status: "PENDING" },
      _count: { _all: true },
    }),
    prisma.loanTransactionDetail.findMany({
      take: 5,
      orderBy: [{ createdAt: "desc" }],
      select: {
        id: true,
        dueDate: true,
        returnedAt: true,
        lateDays: true,
        status: true,
        loanTransaction: {
          select: {
            loanDate: true,
            student: {
              select: {
                nis: true,
                fullName: true,
                class: { select: { name: true } },
              },
            },
          },
        },
        bookCopy: {
          select: {
            copyCode: true,
            book: {
              select: {
                title: true,
                shelf: { select: { code: true, name: true } },
              },
            },
          },
        },
      },
    }),
  ]);

  const activeTitles = bookGroups.find((g) => g.isActive)?._count._all ?? 0;
  const inactiveTitles = bookGroups.find((g) => !g.isActive)?._count._all ?? 0;
  const totalTitles = activeTitles + inactiveTitles;

  const countByCopyStatus = (status: string) =>
    copyGroups.find((g) => g.status === status)?._count._all ?? 0;

  const availableCopies = countByCopyStatus("AVAILABLE");
  const borrowedCopies = countByCopyStatus("BORROWED");
  const damagedCopies = countByCopyStatus("DAMAGED");
  const lostCopies = countByCopyStatus("LOST");
  const totalCopies = availableCopies + borrowedCopies + damagedCopies + lostCopies;

  const onTimeBorrowedCount = Math.max(0, borrowedDetailsCount - overdueBorrowedCount);
  const suspendedStudentsCount = activeSanctionStudents.length;

  const repairObligations =
    obligationGroups.find((g) => g.type === "REPAIR")?._count._all ?? 0;
  const replaceObligations =
    obligationGroups.find((g) => g.type === "REPLACE_BOOK")?._count._all ?? 0;
  const totalPendingObligations = repairObligations + replaceObligations;

  const metrics: DashboardMetricItem[] = [
    {
      id: "total-titles",
      title: "Total Judul Buku",
      value: formatNumber(totalTitles),
      unit: "Judul",
      badgeText: "Katalog Terdata",
      badgeVariant: "success",
      description: `${formatNumber(activeTitles)} judul aktif • ${formatNumber(inactiveTitles)} nonaktif`,
      iconName: "book-open",
    },
    {
      id: "total-copies",
      title: "Total Eksemplar Fisik",
      value: formatNumber(totalCopies),
      unit: "Eks",
      badgeText: "Inventaris Total",
      badgeVariant: "neutral",
      description: `Terdaftar di tabel eksemplar fisik`,
      iconName: "layers",
    },
    {
      id: "available-copies",
      title: "Buku Tersedia di Rak",
      value: formatNumber(availableCopies),
      unit: "Eks",
      badgeText: `${formatPct(availableCopies, totalCopies)} Siap Pinjam`,
      badgeVariant: "success",
      description: "Siap dipinjam siswa perpustakaan",
      iconName: "check-circle",
      highlightColor: "text-emerald-700",
    },
    {
      id: "borrowed-copies",
      title: "Buku Dipinjam",
      value: formatNumber(borrowedCopies),
      unit: "Eks",
      badgeText: `${formatPct(borrowedCopies, totalCopies)} Beredar`,
      badgeVariant: "info",
      description: `${formatNumber(borrowedDetailsCount)} detail peminjaman aktif`,
      iconName: "arrow-left-right",
      highlightColor: "text-blue-700",
    },
    {
      id: "damaged-copies",
      title: "Buku Rusak",
      value: formatNumber(damagedCopies),
      unit: "Eks",
      badgeText: damagedCopies > 0 ? "Perlu Perbaikan" : "Kondisi Baik",
      badgeVariant: damagedCopies > 0 ? "warning" : "success",
      description: "Eksemplar berstatus rusak di inventaris",
      iconName: "alert-triangle",
      highlightColor: "text-amber-700",
    },
    {
      id: "lost-copies",
      title: "Buku Hilang",
      value: formatNumber(lostCopies),
      unit: "Eks",
      badgeText: lostCopies > 0 ? "Kasus Terdata" : "Nihil",
      badgeVariant: lostCopies > 0 ? "danger" : "success",
      description: "Eksemplar berstatus hilang di inventaris",
      iconName: "x-circle",
      highlightColor: "text-rose-600",
    },
    {
      id: "active-loans",
      title: "Peminjaman Aktif",
      value: formatNumber(activeLoanTransactions),
      unit: "Transaksi",
      badgeText: "Sirkulasi Berjalan",
      badgeVariant: "success",
      description: `${formatNumber(onTimeBorrowedCount)} tepat waktu • ${formatNumber(overdueBorrowedCount)} terlambat`,
      iconName: "clock",
      highlightColor: "text-emerald-700",
    },
    {
      id: "suspended-students",
      title: "Siswa Ter-skorsing",
      value: formatNumber(suspendedStudentsCount),
      unit: "Siswa",
      badgeText: suspendedStudentsCount > 0 ? "Akses Ditangguhkan" : "Bebas Sanksi",
      badgeVariant: suspendedStudentsCount > 0 ? "danger" : "success",
      description: "Siswa dengan skorsing keterlambatan aktif",
      iconName: "shield-alert",
      highlightColor: "text-rose-600",
    },
    {
      id: "active-replacements",
      title: "Kewajiban Penggantian Aktif",
      value: formatNumber(totalPendingObligations),
      unit: "Kasus",
      badgeText: totalPendingObligations > 0 ? "Menunggu Verifikasi" : "Nihil",
      badgeVariant: totalPendingObligations > 0 ? "warning" : "success",
      description: `${formatNumber(repairObligations)} perbaikan • ${formatNumber(replaceObligations)} ganti buku`,
      iconName: "file-check",
      highlightColor: "text-amber-700",
    },
  ];

  const transactions: TransactionRecord[] = recentDetails.map((d) => {
    const loanYmd = dateToYmd(d.loanTransaction.loanDate);
    const dueYmd = dateToYmd(d.dueDate);
    const shelf = d.bookCopy.book.shelf;
    const shelfLocation = shelf ? `Rak ${shelf.code}` : "Belum Ditetapkan";

    let status: TransactionStatus = "BORROWED";
    let statusLabel = "Dipinjam";
    let dueStatus: TransactionRecord["dueStatus"];

    if (d.status === "BORROWED") {
      const diff = diffYmdDays(todayYmd, dueYmd);
      if (diff < 0) {
        status = "OVERDUE";
        statusLabel = "Terlambat";
        dueStatus = {
          label: `+${Math.abs(diff)} Hari Lewat`,
          isOverdue: true,
          colorClass: "text-rose-600 dark:text-rose-400 font-bold",
        };
      } else if (diff === 0) {
        status = "BORROWED";
        statusLabel = "Dipinjam";
        dueStatus = {
          label: "Jatuh Tempo Hari Ini",
          isOverdue: false,
          isDueToday: true,
          colorClass: "text-amber-600 dark:text-amber-400 font-semibold",
        };
      } else {
        status = "BORROWED";
        statusLabel = "Dipinjam";
        dueStatus = {
          label: `Sisa ${diff} Hari`,
          isOverdue: false,
          colorClass: "text-emerald-700 dark:text-emerald-400",
        };
      }
    } else if (d.status === "RETURNED") {
      status = "RETURNED";
      statusLabel = "Dikembalikan";
      dueStatus = {
        label: d.returnedAt
          ? `Kembali ${formatIndonesianYmd(dateToYmd(d.returnedAt), true)}`
          : "Dikembalikan",
        isOverdue: false,
        colorClass: "text-slate-500 dark:text-muted-foreground",
      };
    } else if (d.status === "DAMAGED") {
      status = "DAMAGED";
      statusLabel = "Rusak";
      dueStatus = {
        label: "Dikembalikan Rusak",
        isOverdue: true,
        colorClass: "text-amber-700 dark:text-amber-400 font-semibold",
      };
    } else {
      status = "LOST";
      statusLabel = "Hilang";
      dueStatus = {
        label: "Dilaporkan Hilang",
        isOverdue: true,
        colorClass: "text-rose-600 dark:text-rose-400 font-semibold",
      };
    }

    return {
      id: d.id,
      borrower: {
        name: d.loanTransaction.student.fullName,
        nis: d.loanTransaction.student.nis,
        classGrade: d.loanTransaction.student.class?.name ?? "Tanpa Kelas",
      },
      book: {
        title: d.bookCopy.book.title,
        copyCode: d.bookCopy.copyCode,
        shelfLocation,
      },
      loanDate: formatIndonesianYmd(loanYmd, true),
      dueDate: formatIndonesianYmd(dueYmd, true),
      dueStatus,
      status,
      statusLabel,
    };
  });

  return {
    metrics,
    transactions,
    stats: {
      totalBorrowedCopies: borrowedCopies,
      totalOverdueLoans: overdueBorrowedCount,
      recentCount: transactions.length,
    },
  };
}
