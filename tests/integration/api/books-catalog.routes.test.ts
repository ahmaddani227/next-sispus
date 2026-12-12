import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UserRole } from "@prisma-client";

const svc = vi.hoisted(() => ({
  listBooks: vi.fn(),
  createBook: vi.fn(),
}));
vi.mock("@/features/books/services/books.service", () => svc);
vi.mock("@/lib/prisma", () => ({ prisma: {} }));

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

import { GET as catalogGet } from "@/app/api/catalog/route";
import { GET as booksGet, POST as booksPost } from "@/app/api/books/route";

/** Simulasikan sesi login dengan role tertentu (atau belum login jika null). */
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

describe("GET /api/catalog (publik)", () => {
  it("bisa diakses tanpa login dan memakai pageSize default 12", async () => {
    const res = await catalogGet(new Request("http://x/api/catalog?q=fikih"));
    expect(res.status).toBe(200);
    expect(svc.listBooks.mock.calls[0][0]).toMatchObject({ q: "fikih", pageSize: 12 });
  });
  it("400 untuk parameter tidak valid", async () => {
    const res = await catalogGet(new Request("http://x/api/catalog?page=abc"));
    expect(res.status).toBe(400);
  });
});

describe("/api/books (staf)", () => {
  it("401 tanpa login", async () => {
    expect((await booksGet(new Request("http://x/api/books"))).status).toBe(401);
  });
  it("403 untuk role di luar ADMIN/PETUGAS", async () => {
    loginAs("INVALID_ROLE" as UserRole);
    const res = await booksGet(new Request("http://x/api/books"));
    expect(res.status).toBe(403);
  });
  it("POST: 400 bila judul kosong, 201 bila valid", async () => {
    loginAs("PETUGAS");
    const headers = { "content-type": "application/json" };
    const bad = await booksPost(new Request("http://x/api/books", { method: "POST", headers, body: JSON.stringify({ title: "" }) }));
    expect(bad.status).toBe(400);

    svc.createBook.mockResolvedValue({ id: "b1" });
    const ok = await booksPost(new Request("http://x/api/books", { method: "POST", headers, body: JSON.stringify({ title: "Buku A", initialCopies: 2 }) }));
    expect(ok.status).toBe(201);
    expect(svc.createBook.mock.calls[0][0]).toMatchObject({ title: "Buku A", initialCopies: 2 });
  });
  it("POST: 400 bila body bukan JSON", async () => {
    loginAs("ADMIN");
    const res = await booksPost(new Request("http://x/api/books", { method: "POST", body: "bukan json" }));
    expect(res.status).toBe(400);
  });
});
