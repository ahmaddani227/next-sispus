import { AppError } from "./app-error";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new AppError(400, "Body permintaan harus berupa JSON yang valid.");
  }
}

/** Pastikan id berbentuk UUID sebelum menyentuh database (hindari error Prisma). */
export function assertUuid(id: string, label = "Data"): string {
  if (!UUID_RE.test(id)) throw new AppError(404, `${label} tidak ditemukan.`);
  return id;
}

export function searchParamsOf(req: Request): URLSearchParams {
  return new URL(req.url).searchParams;
}
