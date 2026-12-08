import { AppError } from "./app-error";

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status });
}

type ZodLike = { name: string; issues: { path: (string | number)[]; message: string }[] };

function isZodError(e: unknown): e is ZodLike {
  if (typeof e !== "object" || e === null) return false;
  const o = e as Record<string, unknown>;
  if (o.name === "ZodError" && Array.isArray(o.issues)) return true;
  // Zod v3/v4 bisa berbeda nama class — cukup cek bentuk `issues`.
  return Array.isArray(o.issues) && o.issues.length > 0 && typeof (o.issues[0] as { message?: unknown })?.message === "string";
}

function prismaCode(e: unknown): string | null {
  if (typeof e !== "object" || e === null) return null;
  const code = (e as { code?: unknown }).code;
  return typeof code === "string" ? code : null;
}

/** Ubah error apa pun menjadi Response JSON yang konsisten: { message, errors? }. */
export function errorResponse(e: unknown): Response {
  if (e instanceof AppError) {
    return json({ message: e.message, ...(e.details ? { details: e.details } : {}) }, e.status);
  }
  if (isZodError(e)) {
    const errors = e.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
    const first = errors[0];
    const message = first ? (first.path ? `${first.path}: ${first.message}` : first.message) : "Data tidak valid";
    return json({ message, errors }, 400);
  }
  const code = prismaCode(e);
  if (code === "P2002") return json({ message: "Data duplikat: nilai tersebut sudah digunakan." }, 409);
  if (code === "P2003") return json({ message: "Data masih dipakai oleh data lain." }, 409);
  if (code === "P2025") return json({ message: "Data tidak ditemukan." }, 404);

  if (code === "P2021" || code === "P2022") {
    return json(
      { message: "Struktur database belum diperbarui. Jalankan: npx prisma db push, lalu npx prisma generate dan restart server." },
      500,
    );
  }

  console.error("[API ERROR]", e);
  // Saat pengembangan, tampilkan penyebab asli supaya mudah dilacak (hanya mode development).
  const detail = process.env.NODE_ENV === "development" && e instanceof Error ? ` (${e.message.split("\n").filter(Boolean).pop()?.slice(0, 200)})` : "";
  return json({ message: `Terjadi kesalahan pada server.${detail}` }, 500);
}

/** Bungkus isi route handler agar semua error dikonversi otomatis. */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    return errorResponse(e);
  }
}
