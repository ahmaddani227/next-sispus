"use server";

import { revalidatePath } from "next/cache";
import { requireStaffSession } from "@/lib/circulation/circulation";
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
import {
  createLoan,
  createQuickStudent,
  deleteLoanDetail,
  getLoansPageData,
  returnLoanDetail,
  updateLoanDetail,
} from "../services/loans.service";
import type { LoansPageData } from "../types/loans.types";

export type ActionResponse<T = unknown> = {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
};

function revalidateLoanPaths() {
  revalidatePath("/dashboard/loans");
  revalidatePath("/dashboard/loan-extensions");
  revalidatePath("/dashboard");
}

export async function getLoansPageDataAction(): Promise<ActionResponse<LoansPageData>> {
  try {
    await requireStaffSession();
    const data = await getLoansPageData();
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Gagal memuat data transaksi peminjaman.",
    };
  }
}

export async function createLoanAction(
  input: CreateLoanInput,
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

    const result = await createLoan(parsed.data, officer.userId);
    revalidateLoanPaths();

    return {
      success: true,
      message: `Transaksi peminjaman ${result.copyCount} eksemplar buku berhasil disimpan.`,
      data: { transactionId: result.transactionId },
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
  input: UpdateLoanDetailInput,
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

    await updateLoanDetail(parsed.data);
    revalidateLoanPaths();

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
  input: ReturnLoanDetailInput,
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

    const outcome = await returnLoanDetail(parsed.data);
    revalidateLoanPaths();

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
        error instanceof Error ? error.message : "Gagal memproses pengembalian buku.",
    };
  }
}

export async function deleteLoanDetailAction(detailId: string): Promise<ActionResponse> {
  try {
    await requireStaffSession();

    const parsed = deleteLoanDetailSchema.safeParse({ detailId });
    if (!parsed.success) {
      return { success: false, error: "ID detail transaksi tidak valid." };
    }

    await deleteLoanDetail(parsed.data.detailId);
    revalidateLoanPaths();

    return {
      success: true,
      message:
        "Transaksi peminjaman berhasil dibatalkan dan status eksemplar dikembalikan menjadi AVAILABLE.",
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Gagal membatalkan transaksi peminjaman.",
    };
  }
}

export async function createQuickStudentAction(
  input: QuickCreateStudentInput,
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

    const created = await createQuickStudent(parsed.data);
    revalidatePath("/dashboard/loans");

    return {
      success: true,
      message: `Siswa "${created.fullName}" (NIS: ${created.nis}) berhasil didaftarkan.`,
      data: created,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Gagal mendaftarkan siswa baru.",
    };
  }
}
