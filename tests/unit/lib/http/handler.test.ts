import { describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/http/app-error";
import { errorResponse, handle } from "@/lib/http/handler";
import { assertUuid } from "@/lib/http/request";

describe("errorResponse", () => {
  it("AppError → status & pesan sendiri", async () => {
    const r = errorResponse(new AppError(409, "Duplikat"));
    expect(r.status).toBe(409);
    expect(await r.json()).toMatchObject({ message: "Duplikat" });
  });
  it("ZodError → 400 dengan daftar errors", async () => {
    const zodLike = Object.assign(new Error("x"), { name: "ZodError", issues: [{ path: ["title"], message: "Judul wajib diisi" }] });
    const r = errorResponse(zodLike);
    expect(r.status).toBe(400);
    expect(await r.json()).toMatchObject({ message: "title: Judul wajib diisi" });
  });
  it("Prisma P2002 → 409, P2025 → 404", () => {
    expect(errorResponse({ code: "P2002" }).status).toBe(409);
    expect(errorResponse({ code: "P2025" }).status).toBe(404);
  });
  it("error tak dikenal → 500 tanpa membocorkan detail", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const r = errorResponse(new Error("password db: rahasia"));
    expect(r.status).toBe(500);
    expect(JSON.stringify(await r.json())).not.toContain("rahasia");
  });
});

describe("handle & assertUuid", () => {
  it("handle menangkap error dari handler", async () => {
    const r = await handle(async () => {
      throw new AppError(403, "Dilarang");
    });
    expect(r.status).toBe(403);
  });
  it("assertUuid menolak id yang bukan UUID dengan 404", () => {
    expect(() => assertUuid("123")).toThrow();
    expect(assertUuid("11111111-1111-4111-8111-111111111111")).toBe("11111111-1111-4111-8111-111111111111");
  });
});
