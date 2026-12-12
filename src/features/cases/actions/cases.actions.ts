"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/guard";
import { AppError } from "@/lib/app-error";
import { resolveObligationSchema, type ResolveObligationInput } from "../schemas/cases.schema";
import { getCasesData, resolveObligation } from "../services/cases.service";
import type { CasesData } from "../types/cases.types";

export type ActionResponse<T = unknown> = {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
};

const EMPTY: CasesData = { sanctions: [], obligations: [], blockedStudentCount: 0 };

export async function getCasesAction(): Promise<ActionResponse<CasesData>> {
  await requireRole(["ADMIN", "PETUGAS"]);

  try {
    const data = await getCasesData();
    return { success: true, data };
  } catch {
    return {
      success: false,
      error: "Gagal memuat data sanksi dan kewajiban buku.",
      data: EMPTY,
    };
  }
}

export async function resolveObligationAction(
  input: ResolveObligationInput,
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

    await resolveObligation(parsed.data, user.userId);

    revalidatePath("/dashboard/cases");
    revalidatePath("/dashboard/books");
    revalidatePath("/dashboard");

    return { success: true, message: "Kewajiban buku berhasil diverifikasi dan diselesaikan." };
  } catch (error: unknown) {
    if (error instanceof AppError) {
      return { success: false, error: error.message };
    }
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
