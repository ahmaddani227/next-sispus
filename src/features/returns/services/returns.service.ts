import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/app-error";
import { addDays, diffInDays, todayDateOnly, toYmd } from "@/utils/date-only";
import type { ProcessReturnInput } from "../schemas/returns.schema";
import type {
  ActiveLoanItem,
  ActiveLoansResult,
  ReturnResultSummary,
} from "../types/returns.types";

export async function getActiveLoans(): Promise<ActiveLoansResult> {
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

  return { items, today: toYmd(today) };
}

/**
 * Memproses pengembalian satu eksemplar buku (PRD bagian 5 & 6).
 *
 * Semua perubahan dijalankan dalam satu transaksi database:
 *  1. Detail peminjaman diklaim secara atomik (BORROWED -> RETURNED/DAMAGED/LOST).
 *  2. Status eksemplar diperbarui (AVAILABLE/DAMAGED/LOST).
 *  3. Jika terlambat -> buat sanksi skorsing (mulai hari ini, durasi = late_days).
 *  4. Jika rusak/hilang -> buat replacement_obligation berstatus PENDING.
 *  5. Jika seluruh eksemplar dalam transaksi sudah kembali -> transaksi COMPLETED.
 */
export async function processReturn(input: ProcessReturnInput): Promise<ReturnResultSummary> {
  const { detailId, condition, problemType, notes } = input;
  const followUp = problemType === "LOST" ? "REPLACE_BOOK" : input.followUp;
  const returnDate = todayDateOnly();

  return prisma.$transaction(async (tx) => {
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
      throw new AppError(404, "Data peminjaman tidak ditemukan.");
    }
    if (detail.status !== "BORROWED") {
      throw new AppError(409, "Buku ini sudah diproses pengembaliannya.");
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
      throw new AppError(409, "Buku ini sudah diproses pengembaliannya.");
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
}
