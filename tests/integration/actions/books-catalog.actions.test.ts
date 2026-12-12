import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UserRole } from "@prisma-client";

const svc = vi.hoisted(() => ({
  listBooks: vi.fn(),
  createBook: vi.fn(),
}));
vi.mock("@/features/books/services/books.service", () => svc);
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const getAuthCookies = vi.hoisted(() => vi.fn());
const verifyAccessToken = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/cookies", () => ({
  getAuthCookies,
  setAuthCookies: vi.fn(),
}));
vi.mock("@/lib/auth/token", () => ({
  verifyAccessToken,
  generateAccessToken: vi.fn(),
}));
vi.mock("@/lib/auth/session", () => ({
  validateSession: vi.fn().mockResolvedValue(null),
}));

import { getCatalogBooksAction } from "@/features/home/actions/catalog.actions";
import { createBookAction, getBooksAction } from "@/features/books/actions/books.actions";

const loginAs = (role: UserRole | null) => {
  if (!role) {
    getAuthCookies.mockResolvedValue({ accessToken: undefined, refreshToken: undefined });
    verifyAccessToken.mockReturnValue(null);
    return;
  }
  getAuthCookies.mockResolvedValue({ accessToken: "valid-token", refreshToken: undefined });
  verifyAccessToken.mockReturnValue({ userId: "u1", username: "u", fullName: "U", role });
};

beforeEach(() => {
  vi.clearAllMocks();
  loginAs(null);
  vi.stubEnv("NODE_ENV", "test");
  vi.stubEnv("BOOKS_DEV_BYPASS_AUTH", "");
  svc.listBooks.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 12 });
});

describe("getCatalogBooksAction (publik)", () => {
  it("bisa diakses tanpa login dan memakai pageSize default 12 serta status active", async () => {
    const res = await getCatalogBooksAction({ q: "fikih" });
    expect(res.success).toBe(true);
    expect(svc.listBooks.mock.calls[0][0]).toMatchObject({
      q: "fikih",
      pageSize: 12,
      status: "active",
    });
  });

  it("mengembalikan status 400 untuk parameter tidak valid", async () => {
    const res = await getCatalogBooksAction({ page: -1 });
    expect(res.success).toBe(false);
    if (!res.success) expect(res.status).toBe(400);
  });
});

describe("books.actions (staf)", () => {
  it("401 tanpa login", async () => {
    const res = await getBooksAction();
    expect(res.success).toBe(false);
    if (!res.success) expect(res.status).toBe(401);
  });

  it("403 untuk role di luar ADMIN/PETUGAS", async () => {
    loginAs("INVALID_ROLE" as UserRole);
    const res = await getBooksAction();
    expect(res.success).toBe(false);
    if (!res.success) expect(res.status).toBe(403);
  });

  it("createBookAction: 400 bila judul kosong, sukses bila valid", async () => {
    loginAs("PETUGAS");
    const bad = await createBookAction({
      title: "",
      author: null,
      edition: null,
      publicationYear: null,
      shelfId: null,
      initialCopies: 0,
    });
    expect(bad.success).toBe(false);
    if (!bad.success) expect(bad.status).toBe(400);

    svc.createBook.mockResolvedValue({ id: "b1" });
    const ok = await createBookAction({
      title: "Buku A",
      author: null,
      edition: null,
      publicationYear: null,
      shelfId: null,
      initialCopies: 2,
    });
    expect(ok).toEqual({ success: true, data: { id: "b1" } });
    expect(svc.createBook.mock.calls[0][0]).toMatchObject({
      title: "Buku A",
      initialCopies: 2,
    });
  });
});
