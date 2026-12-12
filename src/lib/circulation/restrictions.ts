import { prisma } from "@/lib/prisma";
import { todayDateOnly } from "@/utils/date-only";

/**
 * Menyinkronkan status sanksi (PRD 5.3).
 * Sanksi ACTIVE yang masa berlakunya sudah lewat (endDate < hari ini)
 * diubah menjadi COMPLETED. Dipanggil saat halaman manajemen sanksi dibuka.
 */
export async function syncSanctionStatuses(): Promise<void> {
  const today = todayDateOnly();

  await prisma.sanction.updateMany({
    where: {
      status: "ACTIVE",
      endDate: { lt: today },
    },
    data: { status: "COMPLETED" },
  });
}