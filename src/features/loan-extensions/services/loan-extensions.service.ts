import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/app-error";
import { syncSanctionStatuses } from "@/lib/circulation/restrictions";
import {
  addDaysToYmd,
  dateToYmd,
  diffYmdDays,
  formatIndonesianYmd,
  formatWibTime,
  getCirculationSettings,
  getInitials,
  getJakartaTodayYmd,
  syncAndAssessStudentEligibility,
  ymdToUtcDate,
} from "@/lib/circulation/circulation";
import type {
  CreateLoanExtensionInput,
  UpdateLoanExtensionInput,
} from "../schemas/loan-extensions.schema";
import type {
  ExtensionCandidateItem,
  ExtensionHistoryDetail,
  ExtensionHistoryItem,
  ExtensionStatsSummary,
  LoanExtensionsPageData,
} from "../types/loan-extensions.types";

const AV_COLORS: Array<"a1" | "a2" | "a4" | "amber" | "gray"> = [
  "a1",
  "a2",
  "a4",
  "amber",
  "gray",
];

function pickAvColor(
  seed: string,
  isMaxed: boolean,
): "a1" | "a2" | "a4" | "amber" | "gray" {
  if (isMaxed) return "gray";
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AV_COLORS[hash % 4];
}

function buildTrxCode(loanDateYmd: string, txId: string): string {
  const compactDate = loanDateYmd.replace(/-/g, "").slice(0, 6);
  const shortHex = txId.replace(/-/g, "").slice(0, 4).toUpperCase();
  return `TRX-PJM-${compactDate}-${shortHex}`;
}

export async function getLoanExtensionsPageData(): Promise<LoanExtensionsPageData> {
  const todayYmd = getJakartaTodayYmd();
  const todayDate = ymdToUtcDate(todayYmd);
  const approachingLimitYmd = addDaysToYmd(todayYmd, 2);

  await syncSanctionStatuses(prisma, todayDate);

  const [settings, borrowedDetails, recentExtensions] = await Promise.all([
    getCirculationSettings(prisma),
    prisma.loanTransactionDetail.findMany({
      where: { status: "BORROWED" },
      select: {
        id: true,
        loanTransactionId: true,
        dueDate: true,
        loanTransaction: {
          select: {
            loanDate: true,
            processor: { select: { fullName: true } },
            student: {
              select: {
                id: true,
                nis: true,
                fullName: true,
                status: true,
                class: { select: { name: true, academicYear: true } },
                sanctions: {
                  where: { status: "ACTIVE", endDate: { gte: todayDate } },
                  select: { endDate: true },
                  orderBy: { endDate: "desc" },
                  take: 1,
                },
                replacementObligations: {
                  where: { status: "PENDING" },
                  select: { id: true },
                  take: 1,
                },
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
                author: true,
                shelf: { select: { code: true, name: true } },
              },
            },
          },
        },
        _count: { select: { extensions: true } },
      },
      orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
    }),
    prisma.loanExtension.findMany({
      take: 25,
      select: {
        id: true,
        loanTransactionDetailId: true,
        previousDueDate: true,
        newDueDate: true,
        reason: true,
        createdAt: true,
        extender: { select: { fullName: true } },
        loanTransactionDetail: {
          select: {
            status: true,
            extensions: {
              take: 1,
              orderBy: { createdAt: "desc" },
              select: { id: true },
            },
            bookCopy: {
              select: {
                copyCode: true,
                book: { select: { title: true } },
              },
            },
            loanTransaction: {
              select: {
                student: {
                  select: {
                    nis: true,
                    fullName: true,
                    class: { select: { name: true } },
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  let approachingDueCount = 0;
  let eligibleCount = 0;
  let maxedCount = 0;

  const candidates: ExtensionCandidateItem[] = borrowedDetails.map((d) => {
    const student = d.loanTransaction.student;
    const used = d._count.extensions;
    const pinjamYmd = dateToYmd(d.loanTransaction.loanDate);
    const tempoYmd = dateToYmd(d.dueDate);
    const isMaxed = used >= settings.MAX_LOAN_EXTENSIONS;

    let blockReason: string | null = null;
    if (settings.MAX_LOAN_EXTENSIONS === 0) {
      blockReason = "Fitur perpanjangan dinonaktifkan pada pengaturan sistem.";
    } else if (isMaxed) {
      blockReason = `Batas maksimal perpanjangan tercapai (${used}/${settings.MAX_LOAN_EXTENSIONS}).`;
    } else if (student.status !== "ACTIVE") {
      blockReason = "Status siswa tidak aktif (INACTIVE).";
    } else if (student.sanctions.length > 0) {
      blockReason = `Siswa memiliki skorsing aktif s.d. ${formatIndonesianYmd(
        dateToYmd(student.sanctions[0].endDate),
      )}.`;
    } else if (student.replacementObligations.length > 0) {
      blockReason = "Siswa memiliki kewajiban buku rusak/hilang PENDING.";
    }

    const canExtend = blockReason === null;
    if (canExtend) eligibleCount++;
    if (isMaxed) maxedCount++;
    if (tempoYmd <= approachingLimitYmd) approachingDueCount++;

    const shelf = d.bookCopy.book.shelf;
    const lokasi = shelf ? `${shelf.code} (${shelf.name})` : "Belum Ditetapkan";

    return {
      id: d.id,
      loanTransactionId: d.loanTransactionId,
      transactionCode: buildTrxCode(pinjamYmd, d.loanTransactionId),
      studentId: student.id,
      ini: getInitials(student.fullName),
      avatarColor: pickAvColor(student.id, isMaxed),
      nama: student.fullName,
      nis: student.nis,
      kelas: student.class?.name ?? "Tanpa Kelas",
      academicYear: student.class?.academicYear ?? "-",
      studentStatus: student.status,
      judul: d.bookCopy.book.title,
      author: d.bookCopy.book.author || "Pengarang Tidak Tercatat",
      kode: d.bookCopy.copyCode,
      lokasi,
      pinjamYmd,
      tempoYmd,
      used,
      maxExtensions: settings.MAX_LOAN_EXTENSIONS,
      canExtend,
      blockReason,
      processedBy: d.loanTransaction.processor.fullName,
    };
  });

  let extensionsTodayCount = 0;

  const history: ExtensionHistoryItem[] = recentExtensions.map((ext) => {
    const createdYmd = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(ext.createdAt);
    const isToday = createdYmd === todayYmd;
    if (isToday) extensionsTodayCount++;

    const lamaYmd = dateToYmd(ext.previousDueDate);
    const baruYmd = dateToYmd(ext.newDueDate);
    const plusDays = diffYmdDays(lamaYmd, baruYmd);
    const student = ext.loanTransactionDetail.loanTransaction.student;
    const latestExtId = ext.loanTransactionDetail.extensions[0]?.id;
    const canModifyOrCancel =
      ext.loanTransactionDetail.status === "BORROWED" && latestExtId === ext.id;

    return {
      id: ext.id,
      loanTransactionDetailId: ext.loanTransactionDetailId,
      waktu: formatWibTime(ext.createdAt),
      tanggalLabel: formatIndonesianYmd(createdYmd, true),
      isToday,
      nama: student.fullName,
      nis: student.nis,
      kelas: student.class?.name ?? "Tanpa Kelas",
      judul: ext.loanTransactionDetail.bookCopy.book.title,
      kode: ext.loanTransactionDetail.bookCopy.copyCode,
      lamaYmd,
      baruYmd,
      plusDays,
      reason: ext.reason || "-",
      extendedByName: ext.extender.fullName,
      loanStatus: ext.loanTransactionDetail.status,
      canModifyOrCancel,
      canDeleteCompleted: ext.loanTransactionDetail.status !== "BORROWED",
    };
  });

  const stats: ExtensionStatsSummary = {
    extensionsTodayCount,
    activeBorrowedCount: borrowedDetails.length,
    approachingDueCount,
    eligibleCount,
    maxedCount,
  };

  return { candidates, history, stats, settings };
}

export async function extendLoan(
  input: CreateLoanExtensionInput,
  officerUserId: string,
): Promise<{ extensionId: string; newDueDateYmd: string }> {
  const { loanTransactionDetailId, extensionDays, reason } = input;
  const todayYmd = getJakartaTodayYmd();

  return prisma.$transaction(async (tx) => {
    const [settings, detail] = await Promise.all([
      getCirculationSettings(tx),
      tx.loanTransactionDetail.findUnique({
        where: { id: loanTransactionDetailId },
        select: {
          id: true,
          dueDate: true,
          returnedAt: true,
          status: true,
          loanTransaction: { select: { studentId: true } },
          _count: { select: { extensions: true } },
        },
      }),
    ]);

    if (settings.MAX_LOAN_EXTENSIONS <= 0) {
      throw new AppError(
        400,
        "Perpanjangan peminjaman saat ini dinonaktifkan oleh Administrator.",
      );
    }

    if (!detail) {
      throw new AppError(404, "Detail peminjaman buku tidak ditemukan.");
    }
    if (detail.status !== "BORROWED" || detail.returnedAt !== null) {
      throw new AppError(
        409,
        "Hanya buku yang masih berstatus BORROWED dan belum dikembalikan yang dapat diperpanjang.",
      );
    }

    if (detail._count.extensions >= settings.MAX_LOAN_EXTENSIONS) {
      throw new AppError(
        409,
        `Buku ini sudah mencapai batas maksimal perpanjangan (${settings.MAX_LOAN_EXTENSIONS}×).`,
      );
    }

    const eligibility = await syncAndAssessStudentEligibility(
      tx,
      detail.loanTransaction.studentId,
      settings.MAX_ACTIVE_LOANS,
      todayYmd,
    );

    if (!eligibility.isStudentActive) {
      throw new AppError(409, "Status siswa saat ini INACTIVE. Perpanjangan ditolak.");
    }
    if (eligibility.activeSanctionsCount > 0 && eligibility.latestSanctionEndDateYmd) {
      throw new AppError(
        409,
        `Siswa memiliki skorsing aktif hingga ${formatIndonesianYmd(
          eligibility.latestSanctionEndDateYmd,
        )}. Perpanjangan ditolak.`,
      );
    }
    if (eligibility.pendingObligationsCount > 0) {
      throw new AppError(
        409,
        "Siswa memiliki kewajiban buku rusak/hilang berstatus PENDING. Perpanjangan ditolak.",
      );
    }

    const previousDueDate = detail.dueDate;
    const previousDueYmd = dateToYmd(previousDueDate);
    const newDueYmd = addDaysToYmd(previousDueYmd, extensionDays);
    const newDueDate = ymdToUtcDate(newDueYmd);

    // Klaim atomik: pastikan belum diperpanjang/dikembalikan secara paralel oleh petugas lain
    const updatedDetail = await tx.loanTransactionDetail.updateMany({
      where: {
        id: detail.id,
        status: "BORROWED",
        dueDate: previousDueDate,
      },
      data: { dueDate: newDueDate },
    });
    if (updatedDetail.count !== 1) {
      throw new AppError(
        409,
        "Status atau jatuh tempo peminjaman baru saja berubah. Muat ulang halaman lalu coba lagi.",
      );
    }

    const ext = await tx.loanExtension.create({
      data: {
        loanTransactionDetailId: detail.id,
        previousDueDate,
        newDueDate,
        extendedBy: officerUserId,
        reason: reason?.trim() || null,
      },
      select: { id: true },
    });

    return { extensionId: ext.id, newDueDateYmd: newDueYmd };
  });
}

export async function updateLoanExtensionReason(input: UpdateLoanExtensionInput): Promise<void> {
  try {
    await prisma.loanExtension.update({
      where: { id: input.id },
      data: { reason: input.reason || null },
      select: { id: true },
    });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2025"
    ) {
      throw new AppError(404, "Data histori perpanjangan tidak ditemukan.");
    }
    throw error;
  }
}

export async function cancelLoanExtension(id: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const ext = await tx.loanExtension.findUnique({
      where: { id },
      select: {
        id: true,
        loanTransactionDetailId: true,
        previousDueDate: true,
        loanTransactionDetail: {
          select: {
            status: true,
            extensions: {
              take: 1,
              orderBy: { createdAt: "desc" },
              select: { id: true },
            },
          },
        },
      },
    });

    if (!ext) {
      throw new AppError(404, "Data histori perpanjangan tidak ditemukan.");
    }

    if (ext.loanTransactionDetail.status !== "BORROWED") {
      throw new AppError(
        409,
        "Perpanjangan pada buku yang sudah dikembalikan tidak dapat dibatalkan.",
      );
    }

    if (ext.loanTransactionDetail.extensions[0]?.id !== ext.id) {
      throw new AppError(
        409,
        "Hanya perpanjangan terbaru pada transaksi ini yang dapat dibatalkan agar histori tanggal tetap konsisten.",
      );
    }

    await tx.loanTransactionDetail.update({
      where: { id: ext.loanTransactionDetailId },
      data: { dueDate: ext.previousDueDate },
    });

    await tx.loanExtension.delete({
      where: { id: ext.id },
    });
  });
}

export async function getLoanExtensionDetail(id: string): Promise<ExtensionHistoryDetail> {
  const ext = await prisma.loanExtension.findUnique({
    where: { id },
    select: {
      id: true,
      previousDueDate: true,
      newDueDate: true,
      reason: true,
      createdAt: true,
      extender: { select: { fullName: true } },
      loanTransactionDetail: {
        select: {
          loanTransactionId: true,
          status: true,
          returnedAt: true,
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
          loanTransaction: {
            select: {
              loanDate: true,
              student: {
                select: {
                  nis: true,
                  fullName: true,
                  class: { select: { name: true, academicYear: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!ext) {
    throw new AppError(404, "Detail histori perpanjangan tidak ditemukan di database.");
  }

  const detail = ext.loanTransactionDetail;
  const loanDateYmd = dateToYmd(detail.loanTransaction.loanDate);
  const previousDueDateYmd = dateToYmd(ext.previousDueDate);
  const newDueDateYmd = dateToYmd(ext.newDueDate);
  const createdYmd = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ext.createdAt);
  const shelf = detail.bookCopy.book.shelf;

  return {
    id: ext.id,
    transactionCode: buildTrxCode(loanDateYmd, detail.loanTransactionId),
    studentName: detail.loanTransaction.student.fullName,
    studentNis: detail.loanTransaction.student.nis,
    studentClass: detail.loanTransaction.student.class?.name ?? "Tanpa Kelas",
    academicYear: detail.loanTransaction.student.class?.academicYear ?? "-",
    bookTitle: detail.bookCopy.book.title,
    bookAuthor: detail.bookCopy.book.author || "Pengarang Tidak Tercatat",
    copyCode: detail.bookCopy.copyCode,
    shelfLabel: shelf ? `${shelf.code} (${shelf.name})` : "Belum Ditetapkan",
    loanDateYmd,
    returnedAtLabel: detail.returnedAt
      ? formatIndonesianYmd(dateToYmd(detail.returnedAt), false)
      : null,
    loanStatus: detail.status,
    previousDueDateYmd,
    newDueDateYmd,
    plusDays: diffYmdDays(previousDueDateYmd, newDueDateYmd),
    reason: ext.reason || "-",
    extendedByName: ext.extender.fullName,
    createdAtLabel: formatIndonesianYmd(createdYmd, false),
    createdTimeLabel: formatWibTime(ext.createdAt),
  };
}

export async function deleteCompletedLoanExtensionHistory(id: string): Promise<void> {
  const ext = await prisma.loanExtension.findUnique({
    where: { id },
    select: {
      id: true,
      loanTransactionDetail: { select: { status: true } },
    },
  });

  if (!ext) {
    throw new AppError(404, "Data histori perpanjangan tidak ditemukan.");
  }

  if (ext.loanTransactionDetail.status === "BORROWED") {
    throw new AppError(
      409,
      "Peminjaman masih aktif (BORROWED). Gunakan tombol Batalkan Perpanjangan untuk membatalkan perpanjangan aktif.",
    );
  }

  await prisma.loanExtension.delete({ where: { id: ext.id } });
}
