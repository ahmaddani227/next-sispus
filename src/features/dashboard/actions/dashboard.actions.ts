"use server";

import { requireRole } from "@/lib/auth/guard";
import { getDashboardData } from "../services/dashboard.service";
import type { DashboardData } from "../types/dashboard.types";

export interface DashboardActionResult {
  success: boolean;
  data?: DashboardData;
  error?: string;
}

export async function getDashboardDataAction(): Promise<DashboardActionResult> {
  await requireRole(["ADMIN", "PETUGAS"]);

  try {
    const data = await getDashboardData();
    return { success: true, data };
  } catch {
    return {
      success: false,
      error: "Gagal memuat data dashboard perpustakaan.",
    };
  }
}
