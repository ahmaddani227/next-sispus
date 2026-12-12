import type { Prisma } from "@prisma-client";
import { prisma } from "@/lib/prisma";
import { todayDateOnly } from "@/utils/date-only";

type DbClient = typeof prisma | Prisma.TransactionClient;

/** Ubah status sanksi ACTIVE yang sudah melewati batas waktu menjadi COMPLETED. */
export async function syncSanctionStatuses(
  db: DbClient = prisma,
  today: Date = todayDateOnly(),
): Promise<void> {
  await db.sanction.updateMany({
    where: {
      status: "ACTIVE",
      endDate: { lt: today },
    },
    data: { status: "COMPLETED" },
  });
}
