import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/app-error";
import {
  dateToYmd,
  diffYmdDays,
  formatIndonesianYmd,
  formatWibTime,
  getInitials,
  getJakartaTodayYmd,
} from "@/lib/circulation/circulation-utils";
import type {
  TransactionDisplayStatus,
  TransactionHistoryDetail,
  TransactionHistoryItem,
  TransactionHistoryPageData,
  TransactionRawStatus,
} from "../types/transactions.types";

function formatTransactionCode(id: string): string {
  return `TRX-${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

function formatDateTimeWib(date: Date): string {
  const ymd = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  return `${formatIndonesianYmd(ymd)} • ${formatWibTime(date)}`;
}

function resolveDeleteEligibility(
  rawStatus: TransactionRawStatus,
  sanctionsCount: number,
  obligationsCount: number
): { canDelete: boolean; deleteBlockedReason: string | null } {
  if (rawStatus === "BORROWED") {
    return {
      canDelete: false,
      deleteBlockedReason:
        "Transaksi masih aktif dipinjam. Selesaikan atau batalkan melalui menu Peminjaman.",
    };
  }

  if (sanctionsCount > 0 || obligationsCount > 0) {
    const refs: string[] = [];
    if (sanctionsCount > 0) refs.push(`${sanctionsCount} sanksi`);
    if (obligationsCount > 0) refs.push(`${obligationsCount} kewajiban`);
    return {
      canDelete: false,
      deleteBlockedReason: `Masih terhubung dengan ${refs.join(" dan ")}. Hapus data terkait di Manajemen Kasus terlebih dahulu.`,
    };
  }

  return { canDelete: true, deleteBlockedReason: null };
}

export async function getTransactionHistoryData(): Promise<TransactionHistoryPageData> {
  const todayYmd = getJakartaTodayYmd();

  const details = await prisma.loanTransactionDetail.findMany({
    orderBy: [{ createdAt: "desc" }],
    select: {
      id: true,
      loanTransactionId: true,
      dueDate: true,
      returnedAt: true,
      returnCondition: true,
      problemType: true,
      lateDays: true,
      status: true,
      loanTransaction: {
        select: {
          loanDate: true,
          student: {
            select: {
              fullName: true,
              nis: true,
              class: { select: { name: true } },
            },
          },
          processor: { select: { fullName: true } },
        },
      },
      bookCopy: {
        select: {
          copyCode: true,
          book: {
            select: {
              title: true,
              author: true,
              shelf: { select: { code: true, name: true } },
            },
          },
        },
      },
      _count: {
        select: {
          extensions: true,
          sanctions: true,
          replacementObligations: true,
        },
      },
    },
  });

  let returnedCount = 0;
  let activeCount = 0;
  let overdueCount = 0;
  let problemCount = 0;
  const classSet = new Set<string>();

  const items: TransactionHistoryItem[] = details.map((d) => {
    const loanDateYmd = dateToYmd(d.loanTransaction.loanDate);
    const dueDateYmd = dateToYmd(d.dueDate);
    const returnedAtYmd = d.returnedAt
      ? new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Jakarta",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(d.returnedAt)
      : null;

    const rawStatus = d.status as TransactionRawStatus;
    let displayStatus: TransactionDisplayStatus = rawStatus;
    let effectiveLateDays = d.lateDays;

    if (rawStatus === "BORROWED") {
      activeCount += 1;
      const overdueDays = diffYmdDays(dueDateYmd, todayYmd);
      if (overdueDays > 0) {
        displayStatus = "OVERDUE";
        overdueCount += 1;
        effectiveLateDays = overdueDays;
      }
    } else if (rawStatus === "RETURNED") {
      returnedCount += 1;
    } else if (rawStatus === "DAMAGED" || rawStatus === "LOST") {
      problemCount += 1;
    }

    const className = d.loanTransaction.student.class?.name ?? "Tanpa Kelas";
    classSet.add(className);

    const shelf = d.bookCopy.book.shelf;
    const shelfLabel = shelf ? `${shelf.code} • ${shelf.name}` : "Tanpa Rak";

    const { canDelete, deleteBlockedReason } = resolveDeleteEligibility(
      rawStatus,
      d._count.sanctions,
      d._count.replacementObligations
    );

    return {
      id: d.id,
      loanTransactionId: d.loanTransactionId,
      transactionCode: formatTransactionCode(d.loanTransactionId),
      studentName: d.loanTransaction.student.fullName,
      studentNis: d.loanTransaction.student.nis,
      studentInitials: getInitials(d.loanTransaction.student.fullName),
      className,
      bookTitle: d.bookCopy.book.title,
      bookAuthor: d.bookCopy.book.author?.trim() || "Penulis tidak tercatat",
      copyCode: d.bookCopy.copyCode,
      shelfLabel,
      loanDateYmd,
      loanDateLabel: formatIndonesianYmd(loanDateYmd),
      dueDateYmd,
      dueDateLabel: formatIndonesianYmd(dueDateYmd),
      returnedAtYmd,
      returnedAtLabel: returnedAtYmd ? formatIndonesianYmd(returnedAtYmd) : null,
      returnedTimeWib: d.returnedAt ? formatWibTime(d.returnedAt) : null,
      rawStatus,
      displayStatus,
      returnCondition: d.returnCondition,
      problemType: d.problemType,
      lateDays: effectiveLateDays,
      isLate: effectiveLateDays > 0,
      extensionsCount: d._count.extensions,
      sanctionsCount: d._count.sanctions,
      obligationsCount: d._count.replacementObligations,
      processedBy: d.loanTransaction.processor.fullName,
      canDelete,
      deleteBlockedReason,
    };
  });

  return {
    items,
    stats: {
      totalRecords: items.length,
      returnedCount,
      activeCount,
      overdueCount,
      problemCount,
    },
    classes: Array.from(classSet).sort((a, b) => a.localeCompare(b, "id")),
  };
}

export async function getTransactionHistoryDetail(
  detailId: string
): Promise<TransactionHistoryDetail> {
  const todayYmd = getJakartaTodayYmd();

  const d = await prisma.loanTransactionDetail.findUnique({
    where: { id: detailId },
    select: {
      id: true,
      loanTransactionId: true,
      dueDate: true,
      returnedAt: true,
      returnCondition: true,
      problemType: true,
      lateDays: true,
      status: true,
      createdAt: true,
      loanTransaction: {
        select: {
          loanDate: true,
          student: {
            select: {
              fullName: true,
              nis: true,
              class: { select: { name: true, academicYear: true } },
            },
          },
          processor: { select: { fullName: true } },
        },
      },
      bookCopy: {
        select: {
          copyCode: true,
          status: true,
          book: {
            select: {
              title: true,
              author: true,
              edition: true,
              publicationYear: true,
              shelf: { select: { code: true, name: true } },
            },
          },
        },
      },
      extensions: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          previousDueDate: true,
          newDueDate: true,
          reason: true,
          createdAt: true,
          extender: { select: { fullName: true } },
        },
      },
      sanctions: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          type: true,
          status: true,
          lateDays: true,
          startDate: true,
          endDate: true,
          reason: true,
        },
      },
      replacementObligations: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          type: true,
          status: true,
          description: true,
          verificationNotes: true,
          resolvedAt: true,
          verifier: { select: { fullName: true } },
        },
      },
    },
  });

  if (!d) {
    throw new AppError(404, "Data riwayat transaksi tidak ditemukan.");
  }

  const loanDateYmd = dateToYmd(d.loanTransaction.loanDate);
  const dueDateYmd = dateToYmd(d.dueDate);
  const returnedAtYmd = d.returnedAt
    ? new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(d.returnedAt)
    : null;

  const rawStatus = d.status as TransactionRawStatus;
  let displayStatus: TransactionDisplayStatus = rawStatus;
  let effectiveLateDays = d.lateDays;

  if (rawStatus === "BORROWED") {
    const overdueDays = diffYmdDays(dueDateYmd, todayYmd);
    if (overdueDays > 0) {
      displayStatus = "OVERDUE";
      effectiveLateDays = overdueDays;
    }
  }

  const shelf = d.bookCopy.book.shelf;
  const shelfLabel = shelf ? `${shelf.code} • ${shelf.name}` : "Tanpa Rak";
  const { canDelete, deleteBlockedReason } = resolveDeleteEligibility(
    rawStatus,
    d.sanctions.length,
    d.replacementObligations.length
  );

  return {
    id: d.id,
    loanTransactionId: d.loanTransactionId,
    transactionCode: formatTransactionCode(d.loanTransactionId),
    studentName: d.loanTransaction.student.fullName,
    studentNis: d.loanTransaction.student.nis,
    studentInitials: getInitials(d.loanTransaction.student.fullName),
    className: d.loanTransaction.student.class?.name ?? "Tanpa Kelas",
    academicYear: d.loanTransaction.student.class?.academicYear ?? null,
    bookTitle: d.bookCopy.book.title,
    bookAuthor: d.bookCopy.book.author?.trim() || "Penulis tidak tercatat",
    bookEdition: d.bookCopy.book.edition,
    bookPublicationYear: d.bookCopy.book.publicationYear,
    copyCode: d.bookCopy.copyCode,
    copyStatus: d.bookCopy.status,
    shelfLabel,
    loanDateYmd,
    loanDateLabel: formatIndonesianYmd(loanDateYmd),
    dueDateYmd,
    dueDateLabel: formatIndonesianYmd(dueDateYmd),
    returnedAtYmd,
    returnedAtLabel: returnedAtYmd ? formatIndonesianYmd(returnedAtYmd) : null,
    returnedTimeWib: d.returnedAt ? formatWibTime(d.returnedAt) : null,
    createdAtLabel: formatDateTimeWib(d.createdAt),
    rawStatus,
    displayStatus,
    returnCondition: d.returnCondition,
    problemType: d.problemType,
    lateDays: effectiveLateDays,
    isLate: effectiveLateDays > 0,
    extensionsCount: d.extensions.length,
    sanctionsCount: d.sanctions.length,
    obligationsCount: d.replacementObligations.length,
    processedBy: d.loanTransaction.processor.fullName,
    canDelete,
    deleteBlockedReason,
    extensions: d.extensions.map((ext) => ({
      id: ext.id,
      previousDueDateLabel: formatIndonesianYmd(dateToYmd(ext.previousDueDate)),
      newDueDateLabel: formatIndonesianYmd(dateToYmd(ext.newDueDate)),
      reason: ext.reason,
      extendedBy: ext.extender.fullName,
      createdAtLabel: formatDateTimeWib(ext.createdAt),
    })),
    sanctions: d.sanctions.map((s) => ({
      id: s.id,
      type: s.type,
      status: s.status,
      lateDays: s.lateDays,
      startDateLabel: formatIndonesianYmd(dateToYmd(s.startDate)),
      endDateLabel: formatIndonesianYmd(dateToYmd(s.endDate)),
      reason: s.reason,
    })),
    obligations: d.replacementObligations.map((ob) => ({
      id: ob.id,
      type: ob.type,
      status: ob.status,
      description: ob.description,
      verificationNotes: ob.verificationNotes,
      verifiedBy: ob.verifier?.fullName ?? null,
      resolvedAtLabel: ob.resolvedAt ? formatDateTimeWib(ob.resolvedAt) : null,
    })),
  };
}

export async function deleteTransactionHistory(detailId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const detail = await tx.loanTransactionDetail.findUnique({
      where: { id: detailId },
      include: {
        _count: {
          select: {
            sanctions: true,
            replacementObligations: true,
          },
        },
      },
    });

    if (!detail) {
      throw new AppError(404, "Data riwayat transaksi tidak ditemukan.");
    }

    const { canDelete, deleteBlockedReason } = resolveDeleteEligibility(
      detail.status as TransactionRawStatus,
      detail._count.sanctions,
      detail._count.replacementObligations
    );

    if (!canDelete) {
      throw new AppError(
        409,
        deleteBlockedReason || "Riwayat transaksi ini tidak dapat dihapus."
      );
    }

    await tx.loanTransactionDetail.delete({
      where: { id: detail.id },
    });

    const remainingDetails = await tx.loanTransactionDetail.count({
      where: { loanTransactionId: detail.loanTransactionId },
    });

    if (remainingDetails === 0) {
      await tx.loanTransaction.delete({
        where: { id: detail.loanTransactionId },
      });
    }
  });
}
