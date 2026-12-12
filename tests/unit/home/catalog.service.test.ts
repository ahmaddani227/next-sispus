import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ shelf: { findMany: vi.fn() } }));
vi.mock("@/lib/prisma", () => ({ prisma: db }));

import { listCatalogShelves } from "@/features/home/services/catalog.service";

beforeEach(() => vi.clearAllMocks());

describe("listCatalogShelves", () => {
  it("menghitung judul aktif, eksemplar, dan eksemplar tersedia per rak", async () => {
    db.shelf.findMany.mockResolvedValue([
      {
        id: "s1", code: "A1", name: "Agama", description: null,
        books: [
          { copies: [{ status: "AVAILABLE" }, { status: "BORROWED" }] },
          { copies: [{ status: "AVAILABLE" }, { status: "LOST" }] },
        ],
      },
      { id: "s2", code: "B1", name: "Tematik", description: "MI", books: [] },
    ]);
    const res = await listCatalogShelves();
    expect(res[0]).toEqual({ id: "s1", code: "A1", name: "Agama", description: null, bookCount: 2, copyCount: 4, availableCount: 2 });
    expect(res[1]).toMatchObject({ bookCount: 0, copyCount: 0, availableCount: 0 });
  });
});
