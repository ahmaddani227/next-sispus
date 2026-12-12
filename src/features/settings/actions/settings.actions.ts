"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/guard";
import { DEFAULT_SETTINGS } from "../constants/settings.constants";
import { systemSettingsSchema, type SystemSettingsInput } from "../schemas/settings.schema";
import {
  getSystemSettings,
  resetSystemSettings,
  updateSystemSettings,
  type SystemSettingsResult,
} from "../services/settings.service";
import type { SystemSettingsValues } from "../types/settings.types";

export type { SystemSettingsResult };

export type ActionResponse<T = unknown> = {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
};

export async function getSystemSettingsAction(): Promise<ActionResponse<SystemSettingsResult>> {
  try {
    await requireRole(["ADMIN"]);
    const data = await getSystemSettings();
    return { success: true, data };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Gagal memuat konfigurasi sistem.",
      data: { values: DEFAULT_SETTINGS, records: [], lastUpdated: null },
    };
  }
}

function revalidateSettingsPaths() {
  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/loans");
  revalidatePath("/dashboard/loan-extensions");
  revalidatePath("/dashboard/students");
}

export async function updateSystemSettingsAction(
  input: SystemSettingsInput,
): Promise<ActionResponse<SystemSettingsValues>> {
  try {
    await requireRole(["ADMIN"]);

    const parsed = systemSettingsSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Data konfigurasi tidak valid.",
      };
    }

    const data = await updateSystemSettings(parsed.data);
    revalidateSettingsPaths();

    return {
      success: true,
      message: "Aturan konfigurasi sistem perpustakaan berhasil diperbarui.",
      data,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat menyimpan konfigurasi sistem.",
    };
  }
}

export async function resetSystemSettingsAction(): Promise<ActionResponse<SystemSettingsValues>> {
  try {
    await requireRole(["ADMIN"]);
    const data = await resetSystemSettings();

    revalidateSettingsPaths();

    return {
      success: true,
      message: "Konfigurasi aturan sistem berhasil dikembalikan ke default",
      data,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Gagal mengembalikan konfigurasi sistem ke default.",
    };
  }
}
