"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/guard";
import {
  createPenggunaSchema,
  deletePenggunaSchema,
  toggleStatusPenggunaSchema,
  updatePenggunaSchema,
  type CreatePenggunaInput,
  type UpdatePenggunaInput,
} from "../schemas/users.schema";
import {
  createUser,
  deleteUser,
  listUsers,
  toggleUserStatus,
  updateUser,
} from "../services/users.service";
import type { Pengguna } from "../types/users.types";

export type ActionResponse<T = unknown> = {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
};

export async function getPenggunaListAction(): Promise<ActionResponse<Pengguna[]>> {
  try {
    const currentAdmin = await requireRole(["ADMIN"]);
    const data = await listUsers(currentAdmin.userId);
    return { success: true, data };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Gagal memuat data pengguna.",
      data: [],
    };
  }
}

export async function createPenggunaAction(
  input: CreatePenggunaInput,
): Promise<ActionResponse<{ id: string }>> {
  try {
    await requireRole(["ADMIN"]);

    const parsed = createPenggunaSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Data input tidak valid.",
      };
    }

    const created = await createUser(parsed.data);
    revalidatePath("/dashboard/users");

    return {
      success: true,
      message: `Akun "${created.nama}" (@${created.username}) berhasil didaftarkan ke sistem SIPUS.`,
      data: { id: created.id },
    };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Terjadi kesalahan saat menambahkan akun pengguna.",
    };
  }
}

export async function updatePenggunaAction(input: UpdatePenggunaInput): Promise<ActionResponse> {
  try {
    await requireRole(["ADMIN"]);

    const parsed = updatePenggunaSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Data input tidak valid.",
      };
    }

    const updated = await updateUser(parsed.data);
    revalidatePath("/dashboard/users");

    return {
      success: true,
      message: `Data akun "${updated.nama}" (@${updated.username}) berhasil diperbarui.`,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Terjadi kesalahan saat memperbarui akun pengguna.",
    };
  }
}

export async function toggleStatusPenggunaAction(
  id: string,
): Promise<ActionResponse<{ newStatus: "Aktif" | "Nonaktif" }>> {
  try {
    const currentAdmin = await requireRole(["ADMIN"]);

    const parsed = toggleStatusPenggunaSchema.safeParse({ id });
    if (!parsed.success) {
      return { success: false, error: "ID pengguna tidak valid." };
    }

    const result = await toggleUserStatus(parsed.data.id, currentAdmin.userId);
    revalidatePath("/dashboard/users");

    return {
      success: true,
      message: `Status akun "${result.fullName}" berhasil diubah menjadi ${result.newStatus}.`,
      data: { newStatus: result.newStatus },
    };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat mengubah status akun pengguna.",
    };
  }
}

export async function deletePenggunaAction(id: string): Promise<ActionResponse> {
  try {
    const currentAdmin = await requireRole(["ADMIN"]);

    const parsed = deletePenggunaSchema.safeParse({ id });
    if (!parsed.success) {
      return { success: false, error: "ID pengguna tidak valid." };
    }

    const deleted = await deleteUser(parsed.data.id, currentAdmin.userId);
    revalidatePath("/dashboard/users");

    return {
      success: true,
      message: `Akun "${deleted.fullName}" (@${deleted.username}) berhasil dihapus dari sistem.`,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Terjadi kesalahan saat menghapus akun pengguna.",
    };
  }
}
