"use server";

import { revalidatePath } from "next/cache";
import { formatIndonesianYmd, requireStaffSession } from "@/lib/circulation/circulation";
import {
  createLoanExtensionSchema,
  deleteLoanExtensionSchema,
  updateLoanExtensionSchema,
  type CreateLoanExtensionInput,
  type UpdateLoanExtensionInput,
} from "../schemas/loan-extensions.schema";
import {
  cancelLoanExtension,
  deleteCompletedLoanExtensionHistory,
  extendLoan,
  getLoanExtensionDetail,
  getLoanExtensionsPageData,
  updateLoanExtensionReason,
} from "../services/loan-extensions.service";
import type {
  ExtensionHistoryDetail,
  LoanExtensionsPageData,
} from "../types/loan-extensions.types";

export type ActionResponse<T = unknown> = {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
};

export async function getLoanExtensionsPageDataAction(): Promise<
  ActionResponse<LoanExtensionsPageData>
> {
  try {
    await requireStaffSession();
    const data = await getLoanExtensionsPageData();
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Gagal memuat data perpanjangan peminjaman.",
    };
  }
}

export async function extendLoanAction(
  input: CreateLoanExtensionInput,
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

    const result = await extendLoan(parsed.data, officer.userId);

    revalidatePath("/dashboard/loan-extensions");
    revalidatePath("/dashboard/loans");
    revalidatePath("/dashboard");

    return {
      success: true,
      message: `Masa pinjam berhasil diperpanjang +${parsed.data.extensionDays} hari hingga ${formatIndonesianYmd(
        result.newDueDateYmd,
      )}.`,
      data: result,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Gagal memproses perpanjangan masa peminjaman.",
    };
  }
}

export async function updateLoanExtensionReasonAction(
  input: UpdateLoanExtensionInput,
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

    await updateLoanExtensionReason(parsed.data);
    revalidatePath("/dashboard/loan-extensions");

    return {
      success: true,
      message: "Catatan alasan perpanjangan berhasil diperbarui.",
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Gagal memperbarui catatan perpanjangan.",
    };
  }
}

export async function cancelLoanExtensionAction(id: string): Promise<ActionResponse> {
  try {
    await requireStaffSession();

    const parsed = deleteLoanExtensionSchema.safeParse({ id });
    if (!parsed.success) {
      return { success: false, error: "ID histori perpanjangan tidak valid." };
    }

    await cancelLoanExtension(parsed.data.id);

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
      error: error instanceof Error ? error.message : "Gagal membatalkan perpanjangan.",
    };
  }
}

export async function getLoanExtensionDetailAction(
  id: string,
): Promise<ActionResponse<ExtensionHistoryDetail>> {
  try {
    await requireStaffSession();

    const parsed = deleteLoanExtensionSchema.safeParse({ id });
    if (!parsed.success) {
      return { success: false, error: "ID histori perpanjangan tidak valid." };
    }

    const data = await getLoanExtensionDetail(parsed.data.id);
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Gagal memuat detail histori perpanjangan.",
    };
  }
}

export async function deleteLoanExtensionHistoryAction(id: string): Promise<ActionResponse> {
  try {
    await requireStaffSession();

    const parsed = deleteLoanExtensionSchema.safeParse({ id });
    if (!parsed.success) {
      return { success: false, error: "ID histori perpanjangan tidak valid." };
    }

    await deleteCompletedLoanExtensionHistory(parsed.data.id);
    revalidatePath("/dashboard/loan-extensions");

    return {
      success: true,
      message: "Data histori perpanjangan berhasil dihapus permanen.",
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Gagal menghapus histori perpanjangan.",
    };
  }
}
