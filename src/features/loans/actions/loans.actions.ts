"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  addDaysToYmd,
  dateToYmd,
  diffYmdDays,
  formatIndonesianYmd,
  getCirculationSettings,
  getInitials,
  getJakartaTodayYmd,
  requireStaffSession,
  syncAndAssessStudentEligibility,
  ymdToUtcDate,
} from "@/lib/circulation/circulation";
import {
  createLoanSchema,
  deleteLoanDetailSchema,
  quickCreateStudentSchema,
  returnLoanDetailSchema,
  updateLoanDetailSchema,
  type CreateLoanInput,
  type QuickCreateStudentInput,
  type ReturnLoanDetailInput,
  type UpdateLoanDetailInput,
} from "../schemas/loans.schema";
import type {
  BookCopyCandidate,
  ClassOption,
  LoanItem,
  LoansPageData,
  LoansStatsSummary,
  StudentCandidate,
} from "../types/loans.types";

export type ActionResponse<T = unknown> = {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
};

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
  lateDays: number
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

export async function getLoansPageDataAction(): Promise<ActionResponse<LoansPageData>> {
  try {
    await requireStaffSession();

    const todayYmd = getJakartaTodayYmd();
    const todayDate = ymdToUtcDate(todayYmd);
    const weekAheadYmd = addDaysToYmd(todayYmd, 7);

    // Sinkronkan sanksi kadaluarsa secara batch sesuai PRD 5.3
    await prisma.sanction.updateMany({
      where: {
        status: "ACTIVE",
        endDate: { lt: todayDate },
      },
      data: { status: "COMPLETED" },
    });

    const settings = await getCirculationSettings(prisma);

    const [details, rawStudents, rawAvailableCopies, rawClasses] =
      await Promise.all([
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
                    class: {
                      select: {
                        id: true,
                        name: true,
                        academicYear: true,
                      },
                    },
                    sanctions: {
                      where: {
                        status: "ACTIVE",
                        endDate: { gte: todayDate },
                      },
                      select: { endDate: true },
                      orderBy: { endDate: "desc" },
                    },
                    replacementObligations: {
                      where: { status: "PENDING" },
                      select: { id: true },
                    },
                    _count: {
                      select: {
                        loanTransactions: true,
                      },
                    },
                  },
                },
                processor: {
                  select: {
                    fullName: true,
                  },
                },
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
                    shelf: {
                      select: {
                        code: true,
                        name: true,
                      },
                    },
                  },
                },
              },
            },
            _count: {
              select: {
                extensions: true,
              },
            },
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
            class: {
              select: {
                name: true,
                academicYear: true,
              },
            },
            sanctions: {
              where: {
                status: "ACTIVE",
                endDate: { gte: todayDate },
              },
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
                shelf: {
                  select: {
                    code: true,
                    name: true,
                  },
                },
              },
            },
          },
          orderBy: [{ copyCode: "asc" }],
        }),
        prisma.class.findMany({
          where: { isActive: true },
          select: {
            id: true,
            name: true,
            academicYear: true,
          },
          orderBy: [{ name: "asc" }],
        }),
      ]);

    // Hitung jumlah pinjaman aktif per siswa dari detail BORROWED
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

        if (dueYmd <= weekAheadYmd) {
          dueThisWeekCount++;
        }
        if (dueYmd <= todayYmd) {
          dueTodayOrOverdueCount++;
        }
        if (dueYmd < todayYmd) {
          overdueActiveCount++;
        } else {
          onTimeCompletedCount++;
        }
        totalEvaluatedForCompliance++;
      } else {
        totalEvaluatedForCompliance++;
        if (d.lateDays === 0) {
          onTimeCompletedCount++;
        }
      }
    }

    const loans: LoanItem[] = details.map((d) => {
      const student = d.loanTransaction.student;
      const book = d.bookCopy.book;
      const loanYmd = dateToYmd(d.loanTransaction.loanDate);
      const dueYmd = dateToYmd(d.dueDate);
      const dueMeta = computeDueMeta(d.status, dueYmd, todayYmd, d.lateDays);

      const activeSanctionsCount = student.sanctions.length;
      const latestSanctionEndDate =
        activeSanctionsCount > 0 ? dateToYmd(student.sanctions[0].endDate) : null;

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
        studentPendingObligationsCount: student.replacementObligations.length,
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
          `Skorsing aktif s.d. ${formatIndonesianYmd(latestSanctionEndDateYmd)}.`
        );
      }
      if (pendingObligationsCount > 0) {
        blockReasons.push(
          `${pendingObligationsCount} tanggungan buku rusak/hilang PENDING.`
        );
      }
      if (activeLoansCount >= settings.MAX_ACTIVE_LOANS) {
        blockReasons.push(
          `Kuota pinjam penuh (${activeLoansCount}/${settings.MAX_ACTIVE_LOANS}).`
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

    return {
      success: true,
      data: {
        loans,
        students,
        availableCopies,
        classes,
        settings,
        stats,
      },
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Gagal memuat data transaksi peminjaman.",
    };
  }
}

export async function createLoanAction(
  input: CreateLoanInput
): Promise<ActionResponse<{ transactionId: string }>> {
  try {
    const officer = await requireStaffSession();

    const parsed = createLoanSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Data peminjaman tidak valid.",
      };
    }

    const { studentId, durationDays } = parsed.data;
    const uniqueCopyIds = Array.from(new Set(parsed.data.bookCopyIds));
    if (uniqueCopyIds.length !== parsed.data.bookCopyIds.length) {
      return {
        success: false,
        error: "Tidak boleh memilih eksemplar buku yang sama dua kali.",
      };
    }

    const todayYmd = getJakartaTodayYmd();
    const loanDate = ymdToUtcDate(todayYmd);
    const dueYmd = addDaysToYmd(todayYmd, durationDays);
    const dueDate = ymdToUtcDate(dueYmd);

    const result = await prisma.$transaction(async (tx) => {
      const settings = await getCirculationSettings(tx);
      const eligibility = await syncAndAssessStudentEligibility(
        tx,
        studentId,
        settings.MAX_ACTIVE_LOANS,
        todayYmd
      );

      if (!eligibility.canBorrow) {
        throw new Error(eligibility.blockReasons[0] || "Siswa tidak memenuhi syarat pinjam.");
      }

      if (
        eligibility.activeLoansCount + uniqueCopyIds.length >
        settings.MAX_ACTIVE_LOANS
      ) {
        const sisa = Math.max(0, settings.MAX_ACTIVE_LOANS - eligibility.activeLoansCount);
        throw new Error(
          `Melebihi batas maksimal peminjaman (${settings.MAX_ACTIVE_LOANS} buku aktif). Sisa kuota siswa saat ini: ${sisa} buku.`
        );
      }

      // Validasi & kunci eksemplar buku secara atomik
      for (const copyId of uniqueCopyIds) {
        const activeExisting = await tx.loanTransactionDetail.findFirst({
          where: {
            bookCopyId: copyId,
            status: "BORROWED",
          },
          select: { id: true },
        });

        if (activeExisting) {
          throw new Error(
            "Salah satu eksemplar buku sedang dalam peminjaman aktif oleh siswa lain."
          );
        }

        const updatedCopy = await tx.bookCopy.updateMany({
          where: {
            id: copyId,
            status: "AVAILABLE",
          },
          data: {
            status: "BORROWED",
          },
        });

        if (updatedCopy.count !== 1) {
          throw new Error(
            "Eksemplar buku tidak ditemukan atau statusnya tidak AVAILABLE."
          );
        }
      }

      const transaction = await tx.loanTransaction.create({
        data: {
          studentId,
          processedBy: officer.userId,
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

      return transaction;
    });

    revalidatePath("/dashboard/loans");
    revalidatePath("/dashboard/loan-extensions");
    revalidatePath("/dashboard");

    return {
      success: true,
      message: `Transaksi peminjaman ${uniqueCopyIds.length} eksemplar buku berhasil disimpan.`,
      data: { transactionId: result.id },
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat menyimpan transaksi peminjaman.",
    };
  }
}

export async function updateLoanDetailAction(
  input: UpdateLoanDetailInput
): Promise<ActionResponse> {
  try {
    await requireStaffSession();

    const parsed = updateLoanDetailSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Data koreksi tidak valid.",
      };
    }

    const { detailId, bookCopyId, dueDateYmd } = parsed.data;
    const nextDueDate = ymdToUtcDate(dueDateYmd);

    await prisma.$transaction(async (tx) => {
      const existing = await tx.loanTransactionDetail.findUnique({
        where: { id: detailId },
        select: {
          id: true,
          bookCopyId: true,
          status: true,
          loanTransaction: {
            select: {
              loanDate: true,
            },
          },
        },
      });

      if (!existing) {
        throw new Error("Detail transaksi peminjaman tidak ditemukan.");
      }

      if (existing.status !== "BORROWED") {
        throw new Error(
          "Hanya peminjaman berstatus BORROWED yang dapat dikoreksi."
        );
      }

      const loanYmd = dateToYmd(existing.loanTransaction.loanDate);
      if (dueDateYmd < loanYmd) {
        throw new Error(
          `Tanggal jatuh tempo (${formatIndonesianYmd(
            dueDateYmd
          )}) tidak boleh lebih awal dari tanggal pinjam (${formatIndonesianYmd(loanYmd)}).`
        );
      }

      // Jika eksemplar ditukar, kembalikan status eksemplar lama & pinjam eksemplar baru secara atomik
      if (bookCopyId !== existing.bookCopyId) {
        const activeConflict = await tx.loanTransactionDetail.findFirst({
          where: {
            bookCopyId,
            status: "BORROWED",
          },
          select: { id: true },
        });
        if (activeConflict) {
          throw new Error("Eksemplar pengganti sedang dipinjam siswa lain.");
        }

        const reserveNew = await tx.bookCopy.updateMany({
          where: { id: bookCopyId, status: "AVAILABLE" },
          data: { status: "BORROWED" },
        });
        if (reserveNew.count !== 1) {
          throw new Error(
            "Eksemplar pengganti tidak tersedia (status bukan AVAILABLE)."
          );
        }

        await tx.bookCopy.update({
          where: { id: existing.bookCopyId },
          data: { status: "AVAILABLE" },
        });
      }

      await tx.loanTransactionDetail.update({
        where: { id: detailId },
        data: {
          bookCopyId,
          dueDate: nextDueDate,
        },
      });
    });

    revalidatePath("/dashboard/loans");
    revalidatePath("/dashboard/loan-extensions");
    revalidatePath("/dashboard");

    return {
      success: true,
      message: "Data transaksi peminjaman berhasil diperbarui.",
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Gagal memperbarui data transaksi peminjaman.",
    };
  }
}

export async function returnLoanDetailAction(
  input: ReturnLoanDetailInput
): Promise<ActionResponse<{ lateDays: number; sanctionCreated: boolean; obligationCreated: boolean }>> {
  try {
    await requireStaffSession();

    const parsed = returnLoanDetailSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Data pengembalian tidak valid.",
      };
    }

    const { detailId, returnCondition, problemType, replacementType, description } =
      parsed.data;

    const todayYmd = getJakartaTodayYmd();
    const todayDate = ymdToUtcDate(todayYmd);
    const now = new Date();

    const outcome = await prisma.$transaction(async (tx) => {
      const detail = await tx.loanTransactionDetail.findUnique({
        where: { id: detailId },
        select: {
          id: true,
          loanTransactionId: true,
          bookCopyId: true,
          dueDate: true,
          status: true,
          loanTransaction: {
            select: {
              studentId: true,
            },
          },
        },
      });

      if (!detail) {
        throw new Error("Detail peminjaman tidak ditemukan.");
      }
      if (detail.status !== "BORROWED") {
        throw new Error("Buku ini sudah diproses pengembalian sebelumnya.");
      }

      const dueYmd = dateToYmd(detail.dueDate);
      const lateDays = Math.max(0, diffYmdDays(dueYmd, todayYmd));

      if (returnCondition === "GOOD") {
        await tx.loanTransactionDetail.update({
          where: { id: detail.id },
          data: {
            status: "RETURNED",
            returnedAt: now,
            returnCondition: "GOOD",
            problemType: null,
            lateDays,
          },
        });

        await tx.bookCopy.update({
          where: { id: detail.bookCopyId },
          data: { status: "AVAILABLE" },
        });
      } else {
        const finalProblemType = problemType!;
        const finalReplacementType =
          finalProblemType === "LOST" ? "REPLACE_BOOK" : replacementType!;

        await tx.loanTransactionDetail.update({
          where: { id: detail.id },
          data: {
            status: finalProblemType,
            returnedAt: now,
            returnCondition: "PROBLEM",
            problemType: finalProblemType,
            lateDays,
          },
        });

        await tx.bookCopy.update({
          where: { id: detail.bookCopyId },
          data: { status: finalProblemType },
        });

        await tx.replacementObligation.create({
          data: {
            studentId: detail.loanTransaction.studentId,
            loanTransactionDetailId: detail.id,
            type: finalReplacementType,
            description:
              description?.trim() ||
              (finalProblemType === "LOST"
                ? "Buku hilang saat dipinjam siswa."
                : "Buku rusak saat pengembalian."),
            status: "PENDING",
          },
        });
      }

      // Sesuai PRD 5.1, 5.2 & 6.5: keterlambatan diproses independen dan langsung aktif hari ini
      let sanctionCreated = false;
      if (lateDays > 0) {
        const endYmd = addDaysToYmd(todayYmd, lateDays - 1);
        await tx.sanction.create({
          data: {
            studentId: detail.loanTransaction.studentId,
            loanTransactionDetailId: detail.id,
            type: "LATE_RETURN",
            reason: `Terlambat mengembalikan buku selama ${lateDays} hari (jatuh tempo ${formatIndonesianYmd(
              dueYmd
            )}).`,
            lateDays,
            startDate: todayDate,
            endDate: ymdToUtcDate(endYmd),
            status: "ACTIVE",
          },
        });
        sanctionCreated = true;
      }

      // Jika seluruh detail dalam transaksi sudah tidak BORROWED, tandai transaksi COMPLETED
      const remainingBorrowed = await tx.loanTransactionDetail.count({
        where: {
          loanTransactionId: detail.loanTransactionId,
          status: "BORROWED",
        },
      });

      if (remainingBorrowed === 0) {
        await tx.loanTransaction.update({
          where: { id: detail.loanTransactionId },
          data: { status: "COMPLETED" },
        });
      }

      return {
        lateDays,
        sanctionCreated,
        obligationCreated: returnCondition === "PROBLEM",
      };
    });

    revalidatePath("/dashboard/loans");
    revalidatePath("/dashboard/loan-extensions");
    revalidatePath("/dashboard");

    const notes: string[] = [];
    if (outcome.sanctionCreated) {
      notes.push(`Skorsing keterlambatan ${outcome.lateDays} hari aktif otomatis.`);
    }
    if (outcome.obligationCreated) {
      notes.push("Kewajiban perbaikan/penggantian buku (PENDING) dicatat.");
    }

    return {
      success: true,
      message:
        notes.length > 0
          ? `Pengembalian diproses. ${notes.join(" ")}`
          : "Buku berhasil dikembalikan dalam kondisi baik.",
      data: outcome,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Gagal memproses pengembalian buku.",
    };
  }
}

export async function deleteLoanDetailAction(
  detailId: string
): Promise<ActionResponse> {
  try {
    await requireStaffSession();

    const parsed = deleteLoanDetailSchema.safeParse({ detailId });
    if (!parsed.success) {
      return {
        success: false,
        error: "ID detail transaksi tidak valid.",
      };
    }

    await prisma.$transaction(async (tx) => {
      const detail = await tx.loanTransactionDetail.findUnique({
        where: { id: detailId },
        select: {
          id: true,
          loanTransactionId: true,
          bookCopyId: true,
          status: true,
          _count: {
            select: {
              sanctions: true,
              replacementObligations: true,
            },
          },
        },
      });

      if (!detail) {
        throw new Error("Data transaksi peminjaman tidak ditemukan.");
      }

      if (detail.status !== "BORROWED") {
        throw new Error(
          "Transaksi yang sudah selesai/dikembalikan tidak dapat dihapus demi menjaga riwayat audit."
        );
      }

      if (detail._count.sanctions > 0 || detail._count.replacementObligations > 0) {
        throw new Error(
          "Transaksi tidak dapat dihapus karena sudah terhubung dengan data sanksi atau kewajiban buku."
        );
      }

      await tx.bookCopy.update({
        where: { id: detail.bookCopyId },
        data: { status: "AVAILABLE" },
      });

      await tx.loanTransactionDetail.delete({
        where: { id: detail.id },
      });

      const siblingCount = await tx.loanTransactionDetail.count({
        where: { loanTransactionId: detail.loanTransactionId },
      });

      if (siblingCount === 0) {
        await tx.loanTransaction.delete({
          where: { id: detail.loanTransactionId },
        });
      } else {
        const remainingBorrowed = await tx.loanTransactionDetail.count({
          where: {
            loanTransactionId: detail.loanTransactionId,
            status: "BORROWED",
          },
        });
        if (remainingBorrowed === 0) {
          await tx.loanTransaction.update({
            where: { id: detail.loanTransactionId },
            data: { status: "COMPLETED" },
          });
        }
      }
    });

    revalidatePath("/dashboard/loans");
    revalidatePath("/dashboard/loan-extensions");
    revalidatePath("/dashboard");

    return {
      success: true,
      message:
        "Transaksi peminjaman berhasil dibatalkan dan status eksemplar dikembalikan menjadi AVAILABLE.",
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Gagal membatalkan transaksi peminjaman.",
    };
  }
}

export async function createQuickStudentAction(
  input: QuickCreateStudentInput
): Promise<ActionResponse<{ id: string; nis: string; fullName: string }>> {
  try {
    await requireStaffSession();

    const parsed = quickCreateStudentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Data siswa tidak valid.",
      };
    }

    const cleanNis = parsed.data.nis.trim();
    const existing = await prisma.student.findUnique({
      where: { nis: cleanNis },
      select: { id: true },
    });

    if (existing) {
      return {
        success: false,
        error: `Siswa dengan NIS "${cleanNis}" sudah terdaftar di database.`,
      };
    }

    const created = await prisma.student.create({
      data: {
        nis: cleanNis,
        fullName: parsed.data.fullName.trim(),
        classId: parsed.data.classId ? parsed.data.classId : null,
        status: "ACTIVE",
      },
      select: {
        id: true,
        nis: true,
        fullName: true,
      },
    });

    revalidatePath("/dashboard/loans");

    return {
      success: true,
      message: `Siswa "${created.fullName}" (NIS: ${created.nis}) berhasil didaftarkan.`,
      data: created,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Gagal mendaftarkan siswa baru.",
    };
  }
}
