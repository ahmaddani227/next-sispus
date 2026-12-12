import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TokenPayload } from "@/lib/auth/token";

const getAuthCookies = vi.hoisted(() => vi.fn());
const verifyAccessToken = vi.hoisted(() => vi.fn());
const validateSession = vi.hoisted(() => vi.fn());

vi.mock("@/lib/auth/cookies", () => ({
  getAuthCookies,
  setAuthCookies: vi.fn(),
}));
vi.mock("@/lib/auth/token", () => ({
  verifyAccessToken,
  generateAccessToken: vi.fn(),
}));
vi.mock("@/lib/auth/session", () => ({
  validateSession,
}));

import { requireActionRole } from "@/lib/auth/guard";

const mockUser = (user: TokenPayload | null) => {
  if (!user) {
    getAuthCookies.mockResolvedValue({ accessToken: undefined, refreshToken: undefined });
    verifyAccessToken.mockReturnValue(null);
    return;
  }
  getAuthCookies.mockResolvedValue({ accessToken: "valid-token", refreshToken: undefined });
  verifyAccessToken.mockReturnValue(user);
};

beforeEach(() => {
  vi.unstubAllEnvs();
  vi.stubEnv("NODE_ENV", "test");
  vi.clearAllMocks();
  validateSession.mockResolvedValue(null);
});

describe("requireActionRole", () => {
  it("401 jika belum login", async () => {
    mockUser(null);
    await expect(requireActionRole()).rejects.toMatchObject({ status: 401 });
  });

  it("mengizinkan ADMIN dan PETUGAS", async () => {
    for (const role of ["ADMIN", "PETUGAS"] as const) {
      mockUser({ userId: "u1", username: "a", fullName: "A", role });
      await expect(requireActionRole()).resolves.toMatchObject({ userId: "u1", role });
    }
  });

  it("bisa membatasi hanya ADMIN", async () => {
    mockUser({ userId: "u1", username: "a", fullName: "A", role: "PETUGAS" });
    await expect(requireActionRole(["ADMIN"])).rejects.toMatchObject({ status: 403 });
  });

  it("bypass dev hanya aktif di luar production", async () => {
    vi.stubEnv("BOOKS_DEV_BYPASS_AUTH", "true");
    await expect(requireActionRole()).resolves.toMatchObject({ role: "ADMIN" });

    vi.stubEnv("NODE_ENV", "production");
    mockUser(null);
    await expect(requireActionRole()).rejects.toMatchObject({ status: 401 });
  });
});
