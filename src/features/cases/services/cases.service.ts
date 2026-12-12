import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/app-error";
import { syncSanctionStatuses } from "@/lib/circulation/restrictions";
import { toYmd } from "@/utils/date-only";
import type { ResolveObligationInput } from "../schemas/cases.schema";
import type { CasesData, ObligationItem, SanctionItem } from "../types/cases.types";

export async function getCasesData(): Promise<CasesData> {
  // PRD 5.3: status sanksi diperbarui saat halaman manajemen sanksi dibuka.
  await syncSanctionStatuses();

  const [sanctionRows, obligationRows] = await Promise.all([
    prisma.sanction.findMany({
      select: {
        id: true,
        studentId: true,
        lateDays: true,
        startDate: true,
        endDate: true,
        status: true,
        student: {
          select: { nis: true, fullName: true, class: { select: { name: true } } },
        },
        loanTransactionDetail: {
          select: {
            bookCopy: {
              select: { copyCode: true, book: { select: { title: true } } },
            },
          },
        },
      },
      orderBy: [{ status: "asc" }, { endDate: "desc" }],
    }),
    prisma.replacementObligation.findMany({
      select: {
        id: true,
        studentId: true,
        type: true,
        description: true,
        verificationNotes: true,
        status: true,
        createdAt: true,
        resolvedAt: true,
        verifier: { select: { fullName: true } },
        student: {
          select: { nis: true, fullName: true, class: { select: { name: true } } },
        },
        loanTransactionDetail: {
          select: {
            problemType: true,
            bookCopy: {
              select: {
                copyCode: true,
                status: true,
                book: { select: { title: true } },
              },
            },
          },
        },
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    }),
  ]);

  const sanctions: SanctionItem[] = sanctionRows.map((s) => ({
    id: s.id,
    studentName: s.student.fullName,
    nis: s.student.nis,
    className: s.student.class?.name ?? null,
    bookTitle: s.loanTransactionDetail.bookCopy.book.title,
    copyCode: s.loanTransactionDetail.bookCopy.copyCode,
    lateDays: s.lateDays,
    startDate: toYmd(s.startDate),
    endDate: toYmd(s.endDate),
    status: s.status,
  }));

  const obligations: ObligationItem[] = obligationRows.map((o) => ({
    id: o.id,
    studentName: o.student.fullName,
    nis: o.student.nis,
    className: o.student.class?.name ?? null,
    bookTitle: o.loanTransactionDetail.bookCopy.book.title,
    copyCode: o.loanTransactionDetail.bookCopy.copyCode,
    copyStatus: o.loanTransactionDetail.bookCopy.status,
    type: o.type,
    problemType: o.loanTransactionDetail.problemType,
    description: o.description,
    verificationNotes: o.verificationNotes,
    verifiedByName: o.verifier?.fullName ?? null,
    status: o.status,
    createdAt: toYmd(o.createdAt),
    resolvedAt: o.resolvedAt ? toYmd(o.resolvedAt) : null,
  }));

  const blocked = new Set<string>();
  sanctionRows.forEach((s) => s.status === "ACTIVE" && blocked.add(s.studentId));
  obligationRows.forEach((o) => o.status === "PENDING" && blocked.add(o.studentId));

  return { sanctions, obligations, blockedStudentCount: blocked.size };
}

/**
 * Menyelesaikan (memverifikasi) kewajiban buku rusak/hilang (PRD 6.4).
 *
 * - REPAIR       : eksemplar yang sama kembali AVAILABLE.
 * - REPLACE_BOOK : eksemplar pengganti dicatat sebagai book_copies baru (AVAILABLE)
 *                  pada judul yang sama; eksemplar lama tetap DAMAGED/LOST sebagai histori.
 */
export async function resolveObligation(
  input: ResolveObligationInput,
  verifiedByUserId: string,
): Promise<void> {
  const { obligationId, verificationNotes, newCopyCode } = input;

  await prisma.$transaction(async (tx) => {
    const obligation = await tx.replacementObligation.findUnique({
      where: { id: obligationId },
      select: {
        id: true,
        type: true,
        status: true,
        loanTransactionDetail: {
          select: {
            bookCopy: { select: { id: true, bookId: true, status: true } },
          },
        },
      },
    });

    if (!obligation) throw new AppError(404, "Data kewajiban tidak ditemukan.");
    if (obligation.status !== "PENDING") {
      throw new AppError(409, "Kewajiban ini sudah diselesaikan atau dibatalkan.");
    }

    const oldCopy = obligation.loanTransactionDetail.bookCopy;

    if (obligation.type === "REPLACE_BOOK") {
      if (!newCopyCode) {
        throw new AppError(400, "Kode eksemplar pengganti wajib diisi.");
      }
      const exists = await tx.bookCopy.findUnique({
        where: { copyCode: newCopyCode },
        select: { id: true },
      });
      if (exists) {
        throw new AppError(
          409,
          `Kode eksemplar "${newCopyCode}" sudah digunakan. Gunakan kode yang berbeda.`,
        );
      }
    }

    // Klaim atomik supaya tidak diselesaikan dua kali.
    const claimed = await tx.replacementObligation.updateMany({
      where: { id: obligationId, status: "PENDING" },
      data: {
        status: "RESOLVED",
        resolvedAt: new Date(),
        verifiedBy: verifiedByUserId,
        verificationNotes: verificationNotes || null,
      },
    });
    if (claimed.count !== 1) {
      throw new AppError(409, "Kewajiban ini sudah diselesaikan atau dibatalkan.");
    }

    if (obligation.type === "REPAIR") {
      // Hanya buku rusak yang dapat kembali tersedia setelah diperbaiki.
      if (oldCopy.status === "DAMAGED") {
        await tx.bookCopy.update({
          where: { id: oldCopy.id },
          data: { status: "AVAILABLE" },
        });
      }
    } else {
      await tx.bookCopy.create({
        data: {
          bookId: oldCopy.bookId,
          copyCode: newCopyCode!,
          status: "AVAILABLE",
        },
      });
    }
  });
}

export async function deleteObligation(id: string): Promise<void> {
  const obligation = await prisma.replacementObligation.findUnique({
    where: { id },
    select: { id: true, status: true },
  });

  if (!obligation) {
    throw new AppError(404, "Data kewajiban tidak ditemukan.");
  }
  if (obligation.status === "PENDING") {
    throw new AppError(
      409,
      "Kewajiban berstatus PENDING belum diverifikasi dan tidak dapat dihapus.",
    );
  }

  await prisma.replacementObligation.delete({ where: { id } });
}

export async function deleteSanction(id: string): Promise<void> {
  const sanction = await prisma.sanction.findUnique({
    where: { id },
    select: { id: true, status: true },
  });

  if (!sanction) {
    throw new AppError(404, "Data skorsing tidak ditemukan.");
  }
  if (sanction.status === "ACTIVE") {
    throw new AppError(
      409,
      "Skorsing yang masih aktif tidak dapat dihapus sampai masa skorsing berakhir.",
    );
  }

  await prisma.sanction.delete({ where: { id } });
}
