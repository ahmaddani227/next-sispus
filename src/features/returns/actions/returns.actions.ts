"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guard";
import { addDays, diffInDays, todayDateOnly, toYmd } from "@/utils/date-only";
import {
  processReturnSchema,
  type ProcessReturnInput,
} from "../schemas/returns.schema";
import type {
  ActiveLoanItem,
  ActiveLoansResult,
  ReturnResultSummary,
} from "../types/returns.types";

export type ActionResponse<T = unknown> = {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
};

/** Error bisnis yang aman ditampilkan ke petugas (bukan error database mentah). */
class ReturnError extends Error {}

export async function getActiveLoansAction(): Promise<
  ActionResponse<ActiveLoansResult>
> {
  await requireRole(["ADMIN", "PETUGAS"]);

  try {
    const today = todayDateOnly();

    const details = await prisma.loanTransactionDetail.findMany({
      where: { status: "BORROWED" },
      select: {
        id: true,
        dueDate: true,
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
            book: { select: { title: true, author: true } },
          },
        },
        _count: { select: { extensions: true } },
      },
      orderBy: [{ dueDate: "asc" }, { id: "asc" }],
    });

    const items: ActiveLoanItem[] = details.map((d) => {
      const daysLeft = diffInDays(d.dueDate, today);
      return {
        id: d.id,
        studentName: d.loanTransaction.student.fullName,
        nis: d.loanTransaction.student.nis,
        className: d.loanTransaction.student.class?.name ?? null,
        bookTitle: d.bookCopy.book.title,
        bookAuthor: d.bookCopy.book.author,
        copyCode: d.bookCopy.copyCode,
        loanDate: toYmd(d.loanTransaction.loanDate),
        dueDate: toYmd(d.dueDate),
        lateDays: Math.max(0, -daysLeft),
        daysLeft,
        extensionCount: d._count.extensions,
      };
    });

    return { success: true, data: { items, today: toYmd(today) } };
  } catch {
    return {
      success: false,
      error: "Gagal memuat daftar buku yang sedang dipinjam.",
      data: { items: [], today: toYmd(todayDateOnly()) },
    };
  }
}

/**
 * Memproses pengembalian satu eksemplar buku (PRD bagian 5 & 6).
 *
 * Semua perubahan dijalankan dalam satu transaksi database:
 *  1. Detail peminjaman diklaim secara atomik (BORROWED -> RETURNED/DAMAGED/LOST),
 *     sehingga dua petugas tidak bisa memproses eksemplar yang sama dua kali.
 *  2. Status eksemplar diperbarui (AVAILABLE/DAMAGED/LOST).
 *  3. Jika terlambat -> buat sanksi skorsing (mulai hari ini, durasi = late_days).
 *  4. Jika rusak/hilang -> buat replacement_obligation berstatus PENDING.
 *  5. Jika seluruh eksemplar dalam transaksi sudah kembali -> transaksi COMPLETED.
 */
export async function processReturnAction(
  input: ProcessReturnInput
): Promise<ActionResponse<ReturnResultSummary>> {
  await requireRole(["ADMIN", "PETUGAS"]);

  try {
    const parsed = processReturnSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message || "Data pengembalian tidak valid.",
      };
    }

    const { detailId, condition, problemType, notes } = parsed.data;
    const followUp =
      problemType === "LOST" ? "REPLACE_BOOK" : parsed.data.followUp;

    const returnDate = todayDateOnly();

    const summary = await prisma.$transaction(async (tx) => {
      const detail = await tx.loanTransactionDetail.findUnique({
        where: { id: detailId },
        select: {
          id: true,
          status: true,
          dueDate: true,
          bookCopyId: true,
          loanTransactionId: true,
          loanTransaction: { select: { studentId: true } },
          bookCopy: {
            select: {
              copyCode: true,
              book: { select: { title: true } },
            },
          },
        },
      });

      if (!detail) {
        throw new ReturnError("Data peminjaman tidak ditemukan.");
      }
      if (detail.status !== "BORROWED") {
        throw new ReturnError("Buku ini sudah diproses pengembaliannya.");
      }

      const lateDays = Math.max(0, diffInDays(returnDate, detail.dueDate));
      const loanStatus = condition === "GOOD" ? "RETURNED" : problemType!;
      const copyStatus = condition === "GOOD" ? "AVAILABLE" : problemType!;

      // 1. Klaim atomik: hanya berhasil jika status masih BORROWED.
      const claimed = await tx.loanTransactionDetail.updateMany({
        where: { id: detailId, status: "BORROWED" },
        data: {
          status: loanStatus,
          returnedAt: new Date(),
          returnCondition: condition,
          problemType: condition === "PROBLEM" ? problemType : null,
          lateDays,
        },
      });
      if (claimed.count !== 1) {
        throw new ReturnError("Buku ini sudah diproses pengembaliannya.");
      }

      // 2. Status eksemplar.
      await tx.bookCopy.update({
        where: { id: detail.bookCopyId },
        data: { status: copyStatus },
      });

      const studentId = detail.loanTransaction.studentId;
      const bookLabel = `"${detail.bookCopy.book.title}" (${detail.bookCopy.copyCode})`;

      // 3. Sanksi keterlambatan: berlaku langsung di hari pengembalian.
      let sanctionEndDate: string | null = null;
      if (lateDays > 0) {
        const endDate = addDays(returnDate, lateDays - 1);
        await tx.sanction.create({
          data: {
            studentId,
            loanTransactionDetailId: detail.id,
            type: "LATE_RETURN",
            reason: `Terlambat ${lateDays} hari mengembalikan buku ${bookLabel}.`,
            lateDays,
            startDate: returnDate,
            endDate,
            status: "ACTIVE",
          },
        });
        sanctionEndDate = toYmd(endDate);
      }

      // 4. Kewajiban buku rusak/hilang (independen dari sanksi).
      let obligationCreated = false;
      if (condition === "PROBLEM" && followUp) {
        const base =
          problemType === "LOST"
            ? `Buku ${bookLabel} dilaporkan hilang.`
            : `Buku ${bookLabel} dikembalikan dalam kondisi rusak.`;
        await tx.replacementObligation.create({
          data: {
            studentId,
            loanTransactionDetailId: detail.id,
            type: followUp,
            description: notes ? `${base} Catatan: ${notes}` : base,
            status: "PENDING",
          },
        });
        obligationCreated = true;
      }

      // 5. Tutup transaksi jika tidak ada eksemplar yang masih dipinjam.
      const stillBorrowed = await tx.loanTransactionDetail.count({
        where: {
          loanTransactionId: detail.loanTransactionId,
          status: "BORROWED",
        },
      });
      if (stillBorrowed === 0) {
        await tx.loanTransaction.update({
          where: { id: detail.loanTransactionId },
          data: { status: "COMPLETED" },
        });
      }

      return { lateDays, sanctionEndDate, obligationCreated };
    });

    revalidatePath("/dashboard/returns");
    revalidatePath("/dashboard/cases");
    revalidatePath("/dashboard");

    const parts = ["Pengembalian berhasil dicatat."];
    if (summary.sanctionEndDate) {
      parts.push(
        `Siswa diskors karena terlambat ${summary.lateDays} hari (sampai ${summary.sanctionEndDate}).`
      );
    }
    if (summary.obligationCreated) {
      parts.push("Kewajiban buku berstatus PENDING telah dibuat.");
    }

    return { success: true, message: parts.join(" "), data: summary };
  } catch (error: unknown) {
    if (error instanceof ReturnError) {
      return { success: false, error: error.message };
    }
    return {
      success: false,
      error: "Terjadi kesalahan saat memproses pengembalian. Silakan coba lagi.",
    };
  }
}
