"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  addDaysToYmd,
  dateToYmd,
  diffYmdDays,
  formatIndonesianYmd,
  formatWibTime,
  getCirculationSettings,
  getInitials,
  getJakartaTodayYmd,
  requireStaffSession,
  syncAndAssessStudentEligibility,
  ymdToUtcDate,
} from "@/lib/circulation/circulation";
import {
  createLoanExtensionSchema,
  deleteLoanExtensionSchema,
  updateLoanExtensionSchema,
  type CreateLoanExtensionInput,
  type UpdateLoanExtensionInput,
} from "../schemas/loan-extensions.schema";
import type {
  ExtensionCandidateItem,
  ExtensionHistoryItem,
  ExtensionStatsSummary,
  LoanExtensionsPageData,
} from "../types/loan-extensions.types";

export type ActionResponse<T = unknown> = {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
};

const AV_COLORS: Array<"a1" | "a2" | "a4" | "amber" | "gray"> = [
  "a1",
  "a2",
  "a4",
  "amber",
  "gray",
];

function pickAvColor(
  seed: string,
  isMaxed: boolean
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

export async function getLoanExtensionsPageDataAction(): Promise<
  ActionResponse<LoanExtensionsPageData>
> {
  try {
    await requireStaffSession();

    const todayYmd = getJakartaTodayYmd();
    const todayDate = ymdToUtcDate(todayYmd);
    const approachingLimitYmd = addDaysToYmd(todayYmd, 2);

    // Sinkronkan sanksi kadaluarsa sesuai PRD 5.3
    await prisma.sanction.updateMany({
      where: {
        status: "ACTIVE",
        endDate: { lt: todayDate },
      },
      data: { status: "COMPLETED" },
    });

    const settings = await getCirculationSettings(prisma);

    const [borrowedDetails, recentExtensions] = await Promise.all([
      prisma.loanTransactionDetail.findMany({
        where: { status: "BORROWED" },
        select: {
          id: true,
          loanTransactionId: true,
          dueDate: true,
          loanTransaction: {
            select: {
              loanDate: true,
              processor: {
                select: { fullName: true },
              },
              student: {
                select: {
                  id: true,
                  nis: true,
                  fullName: true,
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
                  shelf: {
                    select: { code: true, name: true },
                  },
                },
              },
            },
          },
          _count: {
            select: { extensions: true },
          },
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
          extender: {
            select: { fullName: true },
          },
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
                  book: {
                    select: { title: true },
                  },
                },
              },
              loanTransaction: {
                select: {
                  student: {
                    select: {
                      nis: true,
                      fullName: true,
                      class: {
                        select: { name: true },
                      },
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
          dateToYmd(student.sanctions[0].endDate)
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
        canModifyOrCancel,
      };
    });

    const stats: ExtensionStatsSummary = {
      extensionsTodayCount,
      activeBorrowedCount: borrowedDetails.length,
      approachingDueCount,
      eligibleCount,
      maxedCount,
    };

    return {
      success: true,
      data: {
        candidates,
        history,
        stats,
        settings,
      },
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Gagal memuat data perpanjangan peminjaman.",
    };
  }
}

export async function extendLoanAction(
  input: CreateLoanExtensionInput
): Promise<ActionResponse<{ extensionId: string; newDueDateYmd: string }>> {
  try {
    const officer = await requireStaffSession();

    const parsed = createLoanExtensionSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Data perpanjangan tidak valid.",
      };
    }

    const { loanTransactionDetailId, extensionDays, reason } = parsed.data;
    const todayYmd = getJakartaTodayYmd();

    const result = await prisma.$transaction(async (tx) => {
      const settings = await getCirculationSettings(tx);
      if (settings.MAX_LOAN_EXTENSIONS <= 0) {
        throw new Error(
          "Perpanjangan peminjaman saat ini dinonaktifkan oleh Administrator."
        );
      }

      const detail = await tx.loanTransactionDetail.findUnique({
        where: { id: loanTransactionDetailId },
        select: {
          id: true,
          dueDate: true,
          returnedAt: true,
          status: true,
          loanTransaction: {
            select: { studentId: true },
          },
          _count: {
            select: { extensions: true },
          },
        },
      });

      if (!detail) {
        throw new Error("Detail peminjaman buku tidak ditemukan.");
      }
      if (detail.status !== "BORROWED" || detail.returnedAt !== null) {
        throw new Error(
          "Hanya buku yang masih berstatus BORROWED dan belum dikembalikan yang dapat diperpanjang."
        );
      }

      if (detail._count.extensions >= settings.MAX_LOAN_EXTENSIONS) {
        throw new Error(
          `Buku ini sudah mencapai batas maksimal perpanjangan (${settings.MAX_LOAN_EXTENSIONS}×).`
        );
      }

      // Periksa kelayakan siswa sesuai aturan perpustakaan (PRD 7.1)
      const eligibility = await syncAndAssessStudentEligibility(
        tx,
        detail.loanTransaction.studentId,
        settings.MAX_ACTIVE_LOANS,
        todayYmd
      );

      if (!eligibility.isStudentActive) {
        throw new Error("Status siswa saat ini INACTIVE. Perpanjangan ditolak.");
      }
      if (eligibility.activeSanctionsCount > 0 && eligibility.latestSanctionEndDateYmd) {
        throw new Error(
          `Siswa memiliki skorsing aktif hingga ${formatIndonesianYmd(
            eligibility.latestSanctionEndDateYmd
          )}. Perpanjangan ditolak.`
        );
      }
      if (eligibility.pendingObligationsCount > 0) {
        throw new Error(
          "Siswa memiliki kewajiban buku rusak/hilang berstatus PENDING. Perpanjangan ditolak."
        );
      }

      const previousDueDate = detail.dueDate;
      const previousDueYmd = dateToYmd(previousDueDate);
      const newDueYmd = addDaysToYmd(previousDueYmd, extensionDays);
      const newDueDate = ymdToUtcDate(newDueYmd);

      const ext = await tx.loanExtension.create({
        data: {
          loanTransactionDetailId: detail.id,
          previousDueDate,
          newDueDate,
          extendedBy: officer.userId,
          reason: reason?.trim() || null,
        },
        select: { id: true },
      });

      await tx.loanTransactionDetail.update({
        where: { id: detail.id },
        data: { dueDate: newDueDate },
      });

      return { extensionId: ext.id, newDueDateYmd: newDueYmd };
    });

    revalidatePath("/dashboard/loan-extensions");
    revalidatePath("/dashboard/loans");
    revalidatePath("/dashboard");

    return {
      success: true,
      message: `Masa pinjam berhasil diperpanjang +${extensionDays} hari hingga ${formatIndonesianYmd(
        result.newDueDateYmd
      )}.`,
      data: result,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Gagal memproses perpanjangan masa peminjaman.",
    };
  }
}

export async function updateLoanExtensionReasonAction(
  input: UpdateLoanExtensionInput
): Promise<ActionResponse> {
  try {
    await requireStaffSession();

    const parsed = updateLoanExtensionSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Input catatan tidak valid.",
      };
    }

    const existing = await prisma.loanExtension.findUnique({
      where: { id: parsed.data.id },
      select: { id: true },
    });

    if (!existing) {
      return {
        success: false,
        error: "Data histori perpanjangan tidak ditemukan.",
      };
    }

    await prisma.loanExtension.update({
      where: { id: parsed.data.id },
      data: { reason: parsed.data.reason || null },
    });

    revalidatePath("/dashboard/loan-extensions");

    return {
      success: true,
      message: "Catatan alasan perpanjangan berhasil diperbarui.",
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Gagal memperbarui catatan perpanjangan.",
    };
  }
}

export async function cancelLoanExtensionAction(
  id: string
): Promise<ActionResponse> {
  try {
    await requireStaffSession();

    const parsed = deleteLoanExtensionSchema.safeParse({ id });
    if (!parsed.success) {
      return {
        success: false,
        error: "ID histori perpanjangan tidak valid.",
      };
    }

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
        throw new Error("Data histori perpanjangan tidak ditemukan.");
      }

      if (ext.loanTransactionDetail.status !== "BORROWED") {
        throw new Error(
          "Perpanjangan pada buku yang sudah dikembalikan tidak dapat dibatalkan."
        );
      }

      if (ext.loanTransactionDetail.extensions[0]?.id !== ext.id) {
        throw new Error(
          "Hanya perpanjangan terbaru pada transaksi ini yang dapat dibatalkan agar histori tanggal tetap konsisten."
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

    revalidatePath("/dashboard/loan-extensions");
    revalidatePath("/dashboard/loans");
    revalidatePath("/dashboard");

    return {
      success: true,
      message:
        "Perpanjangan terakhir berhasil dibatalkan dan jatuh tempo dikembalikan seperti semula.",
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Gagal membatalkan perpanjangan.",
    };
  }
}
