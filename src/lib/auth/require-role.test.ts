import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
vi.mock("@/lib/auth/guard", () => ({ getCurrentUser: () => getCurrentUser() }));

import { requireRole } from "./require-role";

const req = new Request("http://localhost/api/books");

beforeEach(() => {
  vi.unstubAllEnvs();
  vi.stubEnv("NODE_ENV", "test");
  getCurrentUser.mockReset();
});

describe("requireRole", () => {
  it("401 jika belum login", async () => {
    getCurrentUser.mockResolvedValue(null);
    await expect(requireRole(req)).rejects.toMatchObject({ status: 401 });
  });
  it("mengizinkan ADMIN dan PETUGAS", async () => {
    for (const role of ["ADMIN", "PETUGAS"]) {
      getCurrentUser.mockResolvedValue({ userId: "u1", username: "a", fullName: "A", role });
      await expect(requireRole(req)).resolves.toEqual({ id: "u1", role });
    }
  });
  it("403 untuk KEPALA_PERPUSTAKAAN pada endpoint staf", async () => {
    getCurrentUser.mockResolvedValue({ userId: "u1", username: "a", fullName: "A", role: "KEPALA_PERPUSTAKAAN" });
    await expect(requireRole(req)).rejects.toMatchObject({ status: 403 });
  });
  it("bisa membatasi hanya ADMIN", async () => {
    getCurrentUser.mockResolvedValue({ userId: "u1", username: "a", fullName: "A", role: "PETUGAS" });
    await expect(requireRole(req, ["ADMIN"])).rejects.toMatchObject({ status: 403 });
  });
  it("bypass dev hanya aktif di luar production", async () => {
    vi.stubEnv("BOOKS_DEV_BYPASS_AUTH", "true");
    await expect(requireRole(req)).resolves.toMatchObject({ role: "ADMIN" });
    vi.stubEnv("NODE_ENV", "production");
    getCurrentUser.mockResolvedValue(null);
    await expect(requireRole(req)).rejects.toMatchObject({ status: 401 });
  });
});
