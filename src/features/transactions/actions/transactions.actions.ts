"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/guard";
import { AppError } from "@/lib/app-error";
import { assertUuid } from "@/lib/action-result";
import {
  deleteTransactionHistory,
  getTransactionHistoryData,
  getTransactionHistoryDetail,
} from "../services/transactions.service";
import type {
  TransactionHistoryDetail,
  TransactionHistoryPageData,
} from "../types/transactions.types";

export type ActionResponse<T = unknown> = {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
};

const EMPTY_DATA: TransactionHistoryPageData = {
  items: [],
  stats: {
    totalRecords: 0,
    returnedCount: 0,
    activeCount: 0,
    overdueCount: 0,
    problemCount: 0,
  },
  classes: [],
};

export async function getTransactionHistoryAction(): Promise<
  ActionResponse<TransactionHistoryPageData>
> {
  await requireRole(["ADMIN", "PETUGAS"]);

  try {
    const data = await getTransactionHistoryData();
    return { success: true, data };
  } catch {
    return {
      success: false,
      error: "Gagal memuat data riwayat transaksi.",
      data: EMPTY_DATA,
    };
  }
}

export async function getTransactionHistoryDetailAction(
  detailId: string
): Promise<ActionResponse<TransactionHistoryDetail>> {
  await requireRole(["ADMIN", "PETUGAS"]);

  try {
    const validId = assertUuid(detailId, "Riwayat transaksi");
    const data = await getTransactionHistoryDetail(validId);
    return { success: true, data };
  } catch (error: unknown) {
    if (error instanceof AppError) {
      return { success: false, error: error.message };
    }
    return {
      success: false,
      error: "Gagal memuat detail transaksi.",
    };
  }
}

export async function deleteTransactionHistoryAction(
  detailId: string
): Promise<ActionResponse> {
  await requireRole(["ADMIN", "PETUGAS"]);

  try {
    const validId = assertUuid(detailId, "Riwayat transaksi");
    await deleteTransactionHistory(validId);

    revalidatePath("/dashboard/transactions");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/loans");
    revalidatePath("/dashboard/loan-extensions");
    revalidatePath("/dashboard/books");

    return {
      success: true,
      message: "Riwayat transaksi berhasil dihapus.",
    };
  } catch (error: unknown) {
    if (error instanceof AppError) {
      return { success: false, error: error.message };
    }
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2003"
    ) {
      return {
        success: false,
        error:
          "Riwayat transaksi masih terhubung dengan data sanksi atau kewajiban. Hapus data terkait di Manajemen Kasus terlebih dahulu.",
      };
    }
    return {
      success: false,
      error: "Terjadi kesalahan saat menghapus riwayat transaksi.",
    };
  }
}
