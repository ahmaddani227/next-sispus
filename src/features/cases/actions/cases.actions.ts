"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guard";
import { syncSanctionStatuses } from "@/lib/circulation/restrictions";
import { toYmd } from "@/utils/date-only";
import {
  resolveObligationSchema,
  type ResolveObligationInput,
} from "../schemas/cases.schema";
import type {
  CasesData,
  ObligationItem,
  SanctionItem,
} from "../types/cases.types";

export type ActionResponse<T = unknown> = {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
};

class CaseError extends Error {}

const EMPTY: CasesData = { sanctions: [], obligations: [], blockedStudentCount: 0 };

export async function getCasesAction(): Promise<ActionResponse<CasesData>> {
  await requireRole(["ADMIN", "PETUGAS"]);

  try {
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

    return {
      success: true,
      data: { sanctions, obligations, blockedStudentCount: blocked.size },
    };
  } catch {
    return {
      success: false,
      error: "Gagal memuat data sanksi dan kewajiban buku.",
      data: EMPTY,
    };
  }
}

/**
 * Menyelesaikan (memverifikasi) kewajiban buku rusak/hilang (PRD 6.4).
 *
 * - REPAIR       : eksemplar yang sama kembali AVAILABLE.
 * - REPLACE_BOOK : eksemplar pengganti dicatat sebagai book_copies baru (AVAILABLE)
 *                  pada judul yang sama; eksemplar lama tetap DAMAGED/LOST sebagai histori.
 */
export async function resolveObligationAction(
  input: ResolveObligationInput
): Promise<ActionResponse> {
  const user = await requireRole(["ADMIN", "PETUGAS"]);

  try {
    const parsed = resolveObligationSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Data verifikasi tidak valid.",
      };
    }
    const { obligationId, verificationNotes, newCopyCode } = parsed.data;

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

      if (!obligation) throw new CaseError("Data kewajiban tidak ditemukan.");
      if (obligation.status !== "PENDING") {
        throw new CaseError("Kewajiban ini sudah diselesaikan atau dibatalkan.");
      }

      const oldCopy = obligation.loanTransactionDetail.bookCopy;

      if (obligation.type === "REPLACE_BOOK") {
        if (!newCopyCode) {
          throw new CaseError("Kode eksemplar pengganti wajib diisi.");
        }
        const exists = await tx.bookCopy.findUnique({
          where: { copyCode: newCopyCode },
          select: { id: true },
        });
        if (exists) {
          throw new CaseError(
            `Kode eksemplar "${newCopyCode}" sudah digunakan. Gunakan kode yang berbeda.`
          );
        }
      }

      // Klaim atomik supaya tidak diselesaikan dua kali.
      const claimed = await tx.replacementObligation.updateMany({
        where: { id: obligationId, status: "PENDING" },
        data: {
          status: "RESOLVED",
          resolvedAt: new Date(),
          verifiedBy: user.userId,
          verificationNotes: verificationNotes || null,
        },
      });
      if (claimed.count !== 1) {
        throw new CaseError("Kewajiban ini sudah diselesaikan atau dibatalkan.");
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

    revalidatePath("/dashboard/cases");
    revalidatePath("/dashboard/books");
    revalidatePath("/dashboard");

    return { success: true, message: "Kewajiban buku berhasil diverifikasi dan diselesaikan." };
  } catch (error: unknown) {
    if (error instanceof CaseError) {
      return { success: false, error: error.message };
    }
    // Race kode eksemplar unik (P2002) -> pesan ramah.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return {
        success: false,
        error: "Kode eksemplar pengganti sudah digunakan. Gunakan kode yang berbeda.",
      };
    }
    return {
      success: false,
      error: "Terjadi kesalahan saat menyelesaikan kewajiban. Silakan coba lagi.",
    };
  }
}
