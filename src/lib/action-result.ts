import { AppError } from "./app-error";

export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; status?: number };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function assertUuid(id: string, label = "ID"): string {
  if (!UUID_RE.test(id)) throw new AppError(400, `${label} tidak valid`);
  return id;
}

type ZodLike = { name: string; issues: { path: (string | number)[]; message: string }[] };

function isZodError(e: unknown): e is ZodLike {
  if (typeof e !== "object" || e === null) return false;
  const o = e as Record<string, unknown>;
  if (o.name === "ZodError" && Array.isArray(o.issues)) return true;
  return (
    Array.isArray(o.issues) &&
    o.issues.length > 0 &&
    typeof (o.issues[0] as { message?: unknown })?.message === "string"
  );
}

function prismaCode(e: unknown): string | null {
  if (typeof e !== "object" || e === null) return null;
  const code = (e as { code?: unknown }).code;
  return typeof code === "string" ? code : null;
}

export function toActionError(e: unknown): { success: false; error: string; status: number } {
  if (e instanceof AppError) {
    return { success: false, error: e.message, status: e.status };
  }
  if (isZodError(e)) {
    const first = e.issues[0];
    const path = first?.path.join(".");
    const message = first ? (path ? `${path}: ${first.message}` : first.message) : "Data tidak valid";
    return { success: false, error: message, status: 400 };
  }
  const code = prismaCode(e);
  if (code === "P2002") return { success: false, error: "Data duplikat: nilai tersebut sudah digunakan.", status: 409 };
  if (code === "P2003") return { success: false, error: "Data masih dipakai oleh data lain.", status: 409 };
  if (code === "P2025") return { success: false, error: "Data tidak ditemukan.", status: 404 };
  if (code === "P2021" || code === "P2022") {
    return {
      success: false,
      error: "Struktur database belum diperbarui. Jalankan: npx prisma db push, lalu npx prisma generate dan restart server.",
      status: 500,
    };
  }

  console.error("[ACTION ERROR]", e);
  const detail =
    process.env.NODE_ENV === "development" && e instanceof Error
      ? ` (${e.message.split("\n").filter(Boolean).pop()?.slice(0, 200)})`
      : "";
  return { success: false, error: `Terjadi kesalahan pada server.${detail}`, status: 500 };
}

export async function runAction<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { success: true, data: await fn() };
  } catch (e) {
    return toActionError(e);
  }
}
