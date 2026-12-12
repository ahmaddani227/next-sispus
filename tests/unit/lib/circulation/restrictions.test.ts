import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    sanction: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
  },
}));

import { prisma } from "@/lib/prisma";
import { syncSanctionStatuses } from "@/lib/circulation/restrictions";

describe("syncSanctionStatuses", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2024-01-15T05:00:00Z")); // 12:00 WIB
    vi.mocked(prisma.sanction.updateMany).mockClear();
  });
  afterEach(() => vi.useRealTimers());

  it("hanya mengubah sanksi ACTIVE yang endDate-nya sudah lewat", async () => {
    await syncSanctionStatuses();

    expect(prisma.sanction.updateMany).toHaveBeenCalledTimes(1);
    expect(prisma.sanction.updateMany).toHaveBeenCalledWith({
      where: {
        status: "ACTIVE",
        endDate: { lt: new Date("2024-01-15T00:00:00Z") },
      },
      data: { status: "COMPLETED" },
    });
  });
});