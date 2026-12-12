"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/guard";
import { AppError } from "@/lib/app-error";
import { todayDateOnly, toYmd } from "@/utils/date-only";
import { processReturnSchema, type ProcessReturnInput } from "../schemas/returns.schema";
import { getActiveLoans, processReturn } from "../services/returns.service";
import type { ActiveLoansResult, ReturnResultSummary } from "../types/returns.types";

export type ActionResponse<T = unknown> = {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
};

export async function getActiveLoansAction(): Promise<ActionResponse<ActiveLoansResult>> {
  await requireRole(["ADMIN", "PETUGAS"]);

  try {
    const data = await getActiveLoans();
    return { success: true, data };
  } catch {
    return {
      success: false,
      error: "Gagal memuat daftar buku yang sedang dipinjam.",
      data: { items: [], today: toYmd(todayDateOnly()) },
    };
  }
}

export async function processReturnAction(
  input: ProcessReturnInput,
): Promise<ActionResponse<ReturnResultSummary>> {
  await requireRole(["ADMIN", "PETUGAS"]);

  try {
    const parsed = processReturnSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Data pengembalian tidak valid.",
      };
    }

    const summary = await processReturn(parsed.data);

    revalidatePath("/dashboard/returns");
    revalidatePath("/dashboard/cases");
    revalidatePath("/dashboard");

    const parts = ["Pengembalian berhasil dicatat."];
    if (summary.sanctionEndDate) {
      parts.push(
        `Siswa diskors karena terlambat ${summary.lateDays} hari (sampai ${summary.sanctionEndDate}).`,
      );
    }
    if (summary.obligationCreated) {
      parts.push("Kewajiban buku berstatus PENDING telah dibuat.");
    }

    return { success: true, message: parts.join(" "), data: summary };
  } catch (error: unknown) {
    if (error instanceof AppError) {
      return { success: false, error: error.message };
    }
    return {
      success: false,
      error: "Terjadi kesalahan saat memproses pengembalian. Silakan coba lagi.",
    };
  }
}
