import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { AppError } from "@/lib/app-error";
import { assertUuid, runAction, toActionError } from "@/lib/action-result";

describe("action-result", () => {
  it("mengubah AppError sesuai status dan pesan", () => {
    const res = toActionError(new AppError(409, "Kode sudah dipakai"));
    expect(res).toEqual({ success: false, status: 409, error: "Kode sudah dipakai" });
  });

  it("mengubah ZodError menjadi 400 dengan pesan field", () => {
    const schema = z.object({ title: z.string().min(1, "Judul wajib diisi") });
    const parsed = schema.safeParse({ title: "" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const res = toActionError(parsed.error);
      expect(res.status).toBe(400);
      expect(res.error).toContain("Judul wajib diisi");
    }
  });

  it("memetakan Prisma P2002 -> 409 dan P2025 -> 404", () => {
    expect(toActionError({ code: "P2002" }).status).toBe(409);
    expect(toActionError({ code: "P2025" }).status).toBe(404);
  });

  it("mengembalikan 500 untuk error tak terduga", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const res = toActionError(new Error("boom"));
    expect(res.status).toBe(500);
    spy.mockRestore();
  });

  it("runAction membungkus hasil sukses dan error", async () => {
    const ok = await runAction(async () => ({ id: "1" }));
    expect(ok).toEqual({ success: true, data: { id: "1" } });

    const fail = await runAction(async () => {
      throw new AppError(403, "Dilarang");
    });
    expect(fail).toEqual({ success: false, status: 403, error: "Dilarang" });
  });

  it("assertUuid menolak string bukan UUID", () => {
    expect(() => assertUuid("bukan-uuid", "Buku")).toThrow(AppError);
    expect(assertUuid("550e8400-e29b-41d4-a716-446655440000")).toBe(
      "550e8400-e29b-41d4-a716-446655440000",
    );
  });
});
