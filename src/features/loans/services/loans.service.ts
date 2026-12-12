import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/app-error";
import { syncSanctionStatuses } from "@/lib/circulation/restrictions";
import {
  addDaysToYmd,
  dateToYmd,
  diffYmdDays,
  formatIndonesianYmd,
  getCirculationSettings,
  getInitials,
  getJakartaTodayYmd,
  syncAndAssessStudentEligibility,
  ymdToUtcDate,
} from "@/lib/circulation/circulation";
import type {
  CreateLoanInput,
  QuickCreateStudentInput,
  UpdateLoanDetailInput,
} from "../schemas/loans.schema";
import type {
  BookCopyCandidate,
  ClassOption,
  LoanItem,
  LoansPageData,
  LoansStatsSummary,
  StudentCandidate,
} from "../types/loans.types";

const AVATAR_COLORS: Array<"green" | "blue" | "purple" | "teal" | "amber"> = [
  "green",
  "blue",
  "purple",
  "teal",
  "amber",
];

function pickAvatarColor(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function buildTransactionCode(loanDateYmd: string, txId: string): string {
  const compactDate = loanDateYmd.replace(/-/g, "").slice(0, 6);
  const shortHex = txId.replace(/-/g, "").slice(0, 4).toUpperCase();
  return `TRX-PJM-${compactDate}-${shortHex}`;
}

function computeDueMeta(
  status: "BORROWED" | "RETURNED" | "DAMAGED" | "LOST",
  dueDateYmd: string,
  todayYmd: string,
  lateDays: number,
): {
  remainingDays: number;
  remainingDaysText: string;
  tone: "red" | "orange" | "green" | "neutral";
} {
  if (status !== "BORROWED") {
    if (status === "RETURNED") {
      return {
        remainingDays: 0,
        remainingDaysText: lateDays > 0 ? `Telat ${lateDays} H` : "Tepat Waktu",
        tone: lateDays > 0 ? "red" : "green",
      };
    }
    return {
      remainingDays: 0,
      remainingDaysText: status === "DAMAGED" ? "Buku Rusak" : "Buku Hilang",
      tone: "red",
    };
  }

  const diff = diffYmdDays(todayYmd, dueDateYmd);
  if (diff < 0) {
    return {
      remainingDays: diff,
      remainingDaysText: `Terlambat ${Math.abs(diff)} H`,
      tone: "red",
    };
  }
  if (diff === 0) {
    return {
      remainingDays: 0,
      remainingDaysText: "Hari Ini!",
      tone: "red",
    };
  }
  if (diff <= 2) {
    return {
      remainingDays: diff,
      remainingDaysText: `(Sisa ${diff} H)`,
      tone: "orange",
    };
  }
  return {
    remainingDays: diff,
    remainingDaysText: `(Sisa ${diff} H)`,
    tone: "green",
  };
}

export async function getLoansPageData(): Promise<LoansPageData> {
  const todayYmd = getJakartaTodayYmd();
  const todayDate = ymdToUtcDate(todayYmd);
  const weekAheadYmd = addDaysToYmd(todayYmd, 7);

  await syncSanctionStatuses(prisma, todayDate);

  const [settings, details, rawStudents, rawAvailableCopies, rawClasses] = await Promise.all([
    getCirculationSettings(prisma),
    prisma.loanTransactionDetail.findMany({
      select: {
        id: true,
        loanTransactionId: true,
        dueDate: true,
        returnedAt: true,
        lateDays: true,
        status: true,
        createdAt: true,
        loanTransaction: {
          select: {
            id: true,
            loanDate: true,
            student: {
              select: {
                id: true,
                nis: true,
                fullName: true,
                status: true,
                class: { select: { id: true, name: true, academicYear: true } },
              },
            },
            processor: { select: { fullName: true } },
          },
        },
        bookCopy: {
          select: {
            id: true,
            copyCode: true,
            status: true,
            book: {
              select: {
                id: true,
                title: true,
                author: true,
                edition: true,
                publicationYear: true,
                shelf: { select: { code: true, name: true } },
              },
            },
          },
        },
        _count: { select: { extensions: true } },
      },
      orderBy: [{ createdAt: "desc" }],
    }),
    prisma.student.findMany({
      select: {
        id: true,
        nis: true,
        fullName: true,
        classId: true,
        status: true,
        class: { select: { name: true, academicYear: true } },
        sanctions: {
          where: { status: "ACTIVE", endDate: { gte: todayDate } },
          select: { endDate: true },
          orderBy: { endDate: "desc" },
        },
        replacementObligations: {
          where: { status: "PENDING" },
          select: { id: true },
        },
      },
      orderBy: [{ fullName: "asc" }],
    }),
    prisma.bookCopy.findMany({
      where: { status: "AVAILABLE" },
      select: {
        id: true,
        bookId: true,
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
      orderBy: [{ copyCode: "asc" }],
    }),
    prisma.class.findMany({
      where: { isActive: true },
      select: { id: true, name: true, academicYear: true },
      orderBy: [{ name: "asc" }],
    }),
  ]);

  const activeLoansMap = new Map<string, number>();
  const activeBorrowerIds = new Set<string>();
  const todayTxIds = new Set<string>();

  let todayLoansCount = 0;
  let activeBorrowedCount = 0;
  let dueThisWeekCount = 0;
  let dueTodayOrOverdueCount = 0;
  let overdueActiveCount = 0;
  let onTimeCompletedCount = 0;
  let totalEvaluatedForCompliance = 0;

  for (const d of details) {
    const studentId = d.loanTransaction.student.id;
    const loanYmd = dateToYmd(d.loanTransaction.loanDate);
    const dueYmd = dateToYmd(d.dueDate);

    if (loanYmd === todayYmd) {
      todayLoansCount++;
      todayTxIds.add(d.loanTransactionId);
    }

    if (d.status === "BORROWED") {
      activeLoansMap.set(studentId, (activeLoansMap.get(studentId) ?? 0) + 1);
      activeBorrowerIds.add(studentId);
      activeBorrowedCount++;

      if (dueYmd <= weekAheadYmd) dueThisWeekCount++;
      if (dueYmd <= todayYmd) dueTodayOrOverdueCount++;
      if (dueYmd < todayYmd) {
        overdueActiveCount++;
      } else {
        onTimeCompletedCount++;
      }
      totalEvaluatedForCompliance++;
    } else {
      totalEvaluatedForCompliance++;
      if (d.lateDays === 0) onTimeCompletedCount++;
    }
  }

  // Petakan ringkasan sanksi & kewajiban dari rawStudents agar tidak mengulang subquery di setiap baris detail
  const studentRestrictionMap = new Map<
    string,
    { activeSanctionsCount: number; latestSanctionEndDate: string | null; pendingObligationsCount: number }
  >();
  for (const s of rawStudents) {
    const activeSanctionsCount = s.sanctions.length;
    studentRestrictionMap.set(s.id, {
      activeSanctionsCount,
      latestSanctionEndDate:
        activeSanctionsCount > 0 ? dateToYmd(s.sanctions[0].endDate) : null,
      pendingObligationsCount: s.replacementObligations.length,
    });
  }

  const loans: LoanItem[] = details.map((d) => {
    const student = d.loanTransaction.student;
    const book = d.bookCopy.book;
    const loanYmd = dateToYmd(d.loanTransaction.loanDate);
    const dueYmd = dateToYmd(d.dueDate);
    const dueMeta = computeDueMeta(d.status, dueYmd, todayYmd, d.lateDays);

    const restriction = studentRestrictionMap.get(student.id);
    const activeSanctionsCount = restriction?.activeSanctionsCount ?? 0;
    const latestSanctionEndDate = restriction?.latestSanctionEndDate ?? null;
    const pendingObligationsCount = restriction?.pendingObligationsCount ?? 0;

    return {
      id: d.id,
      loanTransactionId: d.loanTransactionId,
      transactionCode: buildTransactionCode(loanYmd, d.loanTransactionId),
      studentId: student.id,
      studentName: student.fullName,
      studentNis: student.nis,
      studentClass: student.class?.name ?? "Tanpa Kelas",
      studentAcademicYear: student.class?.academicYear ?? "-",
      studentStatus: student.status,
      studentInitial: getInitials(student.fullName),
      studentAvatarColor: pickAvatarColor(student.id),
      studentActiveLoansCount: activeLoansMap.get(student.id) ?? 0,
      studentActiveSanctionsCount: activeSanctionsCount,
      studentLatestSanctionEndDate: latestSanctionEndDate,
      studentPendingObligationsCount: pendingObligationsCount,
      bookId: book.id,
      bookCopyId: d.bookCopy.id,
      bookTitle: book.title,
      bookAuthor: book.author || "Pengarang Tidak Tercatat",
      bookEdition: book.edition || "-",
      bookPublicationYear: book.publicationYear,
      copyCode: d.bookCopy.copyCode,
      bookCopyStatus: d.bookCopy.status,
      shelfCode: book.shelf?.code ?? "-",
      shelfName: book.shelf?.name ?? "Belum Ditetapkan",
      loanDateYmd: loanYmd,
      dueDateYmd: dueYmd,
      loanDateLabel: formatIndonesianYmd(loanYmd, true),
      dueDateLabel: formatIndonesianYmd(dueYmd, true),
      returnedAtLabel: d.returnedAt
        ? formatIndonesianYmd(dateToYmd(d.returnedAt), true)
        : null,
      remainingDays: dueMeta.remainingDays,
      remainingDaysText: dueMeta.remainingDaysText,
      tone: dueMeta.tone,
      status: d.status,
      lateDays: d.lateDays,
      extensionsCount: d._count.extensions,
      processedBy: d.loanTransaction.processor.fullName,
    };
  });

  const students: StudentCandidate[] = rawStudents.map((s) => {
    const activeLoansCount = activeLoansMap.get(s.id) ?? 0;
    const activeSanctionsCount = s.sanctions.length;
    const latestSanctionEndDateYmd =
      activeSanctionsCount > 0 ? dateToYmd(s.sanctions[0].endDate) : null;
    const pendingObligationsCount = s.replacementObligations.length;

    const blockReasons: string[] = [];
    if (s.status !== "ACTIVE") {
      blockReasons.push("Status siswa INACTIVE.");
    }
    if (activeSanctionsCount > 0 && latestSanctionEndDateYmd) {
      blockReasons.push(
        `Skorsing aktif s.d. ${formatIndonesianYmd(latestSanctionEndDateYmd)}.`,
      );
    }
    if (pendingObligationsCount > 0) {
      blockReasons.push(`${pendingObligationsCount} tanggungan buku rusak/hilang PENDING.`);
    }
    if (activeLoansCount >= settings.MAX_ACTIVE_LOANS) {
      blockReasons.push(
        `Kuota pinjam penuh (${activeLoansCount}/${settings.MAX_ACTIVE_LOANS}).`,
      );
    }

    return {
      id: s.id,
      nis: s.nis,
      fullName: s.fullName,
      classId: s.classId,
      className: s.class?.name ?? "Tanpa Kelas",
      status: s.status,
      activeLoansCount,
      maxActiveLoans: settings.MAX_ACTIVE_LOANS,
      activeSanctionsCount,
      latestSanctionEndDateYmd,
      pendingObligationsCount,
      canBorrow: blockReasons.length === 0,
      blockReasons,
    };
  });

  const availableCopies: BookCopyCandidate[] = rawAvailableCopies.map((c) => ({
    id: c.id,
    bookId: c.bookId,
    copyCode: c.copyCode,
    status: c.status,
    title: c.book.title,
    author: c.book.author || "Pengarang Tidak Tercatat",
    edition: c.book.edition || "-",
    publicationYear: c.book.publicationYear,
    shelfCode: c.book.shelf?.code ?? "-",
    shelfName: c.book.shelf?.name ?? "Belum Ditetapkan",
  }));

  const classes: ClassOption[] = rawClasses;

  const complianceRate =
    totalEvaluatedForCompliance > 0
      ? ((onTimeCompletedCount / totalEvaluatedForCompliance) * 100).toFixed(1)
      : "100.0";

  const stats: LoansStatsSummary = {
    todayLoansCount,
    todayTransactionsCount: todayTxIds.size,
    activeBorrowedCount,
    activeBorrowersCount: activeBorrowerIds.size,
    dueThisWeekCount,
    dueTodayOrOverdueCount,
    complianceRateLabel: `${complianceRate}%`,
    overdueCount: overdueActiveCount,
  };

  return { loans, students, availableCopies, classes, settings, stats };
}

export async function createLoan(
  input: CreateLoanInput,
  officerUserId: string,
): Promise<{ transactionId: string; copyCount: number }> {
  const { studentId } = input;
  const uniqueCopyIds = Array.from(new Set(input.bookCopyIds));
  if (uniqueCopyIds.length !== input.bookCopyIds.length) {
    throw new AppError(400, "Tidak boleh memilih eksemplar buku yang sama dua kali.");
  }

  const todayYmd = getJakartaTodayYmd();
  const loanDate = ymdToUtcDate(todayYmd);

  const transaction = await prisma.$transaction(async (tx) => {
    const settings = await getCirculationSettings(tx);
    // Durasi peminjaman selalu mengikuti DEFAULT_LOAN_DAYS terbaru dari system_settings
    const dueDate = ymdToUtcDate(addDaysToYmd(todayYmd, settings.DEFAULT_LOAN_DAYS));
    const eligibility = await syncAndAssessStudentEligibility(
      tx,
      studentId,
      settings.MAX_ACTIVE_LOANS,
      todayYmd,
    );

    if (!eligibility.canBorrow) {
      throw new AppError(
        409,
        eligibility.blockReasons[0] || "Siswa tidak memenuhi syarat pinjam.",
      );
    }

    if (eligibility.activeLoansCount + uniqueCopyIds.length > settings.MAX_ACTIVE_LOANS) {
      const sisa = Math.max(0, settings.MAX_ACTIVE_LOANS - eligibility.activeLoansCount);
      throw new AppError(
        409,
        `Melebihi batas maksimal peminjaman (${settings.MAX_ACTIVE_LOANS} buku aktif). Sisa kuota siswa saat ini: ${sisa} buku.`,
      );
    }

    // Urutkan ID secara konsisten untuk mencegah deadlock dan proses dalam batch (hindari N+1)
    const sortedCopyIds = [...uniqueCopyIds].sort();

    const activeExisting = await tx.loanTransactionDetail.findFirst({
      where: { bookCopyId: { in: sortedCopyIds }, status: "BORROWED" },
      select: { id: true },
    });
    if (activeExisting) {
      throw new AppError(
        409,
        "Salah satu eksemplar buku sedang dalam peminjaman aktif oleh siswa lain.",
      );
    }

    const updatedCopies = await tx.bookCopy.updateMany({
      where: { id: { in: sortedCopyIds }, status: "AVAILABLE" },
      data: { status: "BORROWED" },
    });
    if (updatedCopies.count !== sortedCopyIds.length) {
      throw new AppError(
        409,
        "Eksemplar buku tidak ditemukan atau statusnya tidak AVAILABLE.",
      );
    }

    return tx.loanTransaction.create({
      data: {
        studentId,
        processedBy: officerUserId,
        loanDate,
        status: "ACTIVE",
        details: {
          create: uniqueCopyIds.map((copyId) => ({
            bookCopyId: copyId,
            dueDate,
            lateDays: 0,
            status: "BORROWED",
          })),
        },
      },
      select: { id: true },
    });
  });

  return { transactionId: transaction.id, copyCount: uniqueCopyIds.length };
}

export async function updateLoanDetail(input: UpdateLoanDetailInput): Promise<void> {
  const { detailId, bookCopyId, dueDateYmd } = input;
  const nextDueDate = ymdToUtcDate(dueDateYmd);

  await prisma.$transaction(async (tx) => {
    const existing = await tx.loanTransactionDetail.findUnique({
      where: { id: detailId },
      select: {
        id: true,
        bookCopyId: true,
        status: true,
        loanTransaction: { select: { loanDate: true } },
      },
    });

    if (!existing) {
      throw new AppError(404, "Detail transaksi peminjaman tidak ditemukan.");
    }
    if (existing.status !== "BORROWED") {
      throw new AppError(409, "Hanya peminjaman berstatus BORROWED yang dapat dikoreksi.");
    }

    const loanYmd = dateToYmd(existing.loanTransaction.loanDate);
    if (dueDateYmd < loanYmd) {
      throw new AppError(
        400,
        `Tanggal jatuh tempo (${formatIndonesianYmd(
          dueDateYmd,
        )}) tidak boleh lebih awal dari tanggal pinjam (${formatIndonesianYmd(loanYmd)}).`,
      );
    }

    if (bookCopyId !== existing.bookCopyId) {
      const activeConflict = await tx.loanTransactionDetail.findFirst({
        where: { bookCopyId, status: "BORROWED" },
        select: { id: true },
      });
      if (activeConflict) {
        throw new AppError(409, "Eksemplar pengganti sedang dipinjam siswa lain.");
      }

      const reserveNew = await tx.bookCopy.updateMany({
        where: { id: bookCopyId, status: "AVAILABLE" },
        data: { status: "BORROWED" },
      });
      if (reserveNew.count !== 1) {
        throw new AppError(409, "Eksemplar pengganti tidak tersedia (status bukan AVAILABLE).");
      }

      await tx.bookCopy.update({
        where: { id: existing.bookCopyId },
        data: { status: "AVAILABLE" },
      });
    }

    await tx.loanTransactionDetail.update({
      where: { id: detailId },
      data: { bookCopyId, dueDate: nextDueDate },
    });
  });
}

export async function deleteLoanDetail(detailId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const detail = await tx.loanTransactionDetail.findUnique({
      where: { id: detailId },
      select: {
        id: true,
        loanTransactionId: true,
        bookCopyId: true,
        status: true,
        _count: {
          select: { sanctions: true, replacementObligations: true },
        },
      },
    });

    if (!detail) {
      throw new AppError(404, "Data transaksi peminjaman tidak ditemukan.");
    }
    if (detail.status !== "BORROWED") {
      throw new AppError(
        409,
        "Transaksi yang sudah selesai/dikembalikan tidak dapat dihapus demi menjaga riwayat audit.",
      );
    }
    if (detail._count.sanctions > 0 || detail._count.replacementObligations > 0) {
      throw new AppError(
        409,
        "Transaksi tidak dapat dihapus karena sudah terhubung dengan data sanksi atau kewajiban buku.",
      );
    }

    await Promise.all([
      tx.bookCopy.update({
        where: { id: detail.bookCopyId },
        data: { status: "AVAILABLE" },
      }),
      tx.loanTransactionDetail.delete({
        where: { id: detail.id },
      }),
    ]);

    const [siblingCount, remainingBorrowed] = await Promise.all([
      tx.loanTransactionDetail.count({
        where: { loanTransactionId: detail.loanTransactionId },
      }),
      tx.loanTransactionDetail.count({
        where: { loanTransactionId: detail.loanTransactionId, status: "BORROWED" },
      }),
    ]);

    if (siblingCount === 0) {
      await tx.loanTransaction.delete({
        where: { id: detail.loanTransactionId },
      });
    } else if (remainingBorrowed === 0) {
      await tx.loanTransaction.update({
        where: { id: detail.loanTransactionId },
        data: { status: "COMPLETED" },
      });
    }
  });
}

export async function createQuickStudent(
  input: QuickCreateStudentInput,
): Promise<{ id: string; nis: string; fullName: string }> {
  const cleanNis = input.nis.trim();
  const existing = await prisma.student.findUnique({
    where: { nis: cleanNis },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(409, `Siswa dengan NIS "${cleanNis}" sudah terdaftar di database.`);
  }

  return prisma.student.create({
    data: {
      nis: cleanNis,
      fullName: input.fullName.trim(),
      classId: input.classId ? input.classId : null,
      status: "ACTIVE",
    },
    select: { id: true, nis: true, fullName: true },
  });
}
