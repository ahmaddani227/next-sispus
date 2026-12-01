/**
 * Penjaga akses untuk API route modul Buku/Rak/Katalog.
 * Memakai sistem autentikasi proyek (cookie HttpOnly + refresh otomatis) lewat `getCurrentUser()`,
 * sehingga login yang dibuat modul Authentication langsung berlaku untuk semua endpoint /api/books, dst.
 */
import { getCurrentUser } from "@/lib/auth/guard";
import { AppError } from "@/lib/http/app-error";

export type Role = "ADMIN" | "PETUGAS" | "KEPALA_PERPUSTAKAAN";
export const STAFF_ROLES: readonly Role[] = ["ADMIN", "PETUGAS"];
export interface AuthUser {
  id: string;
  role: Role;
}

export async function requireRole(_req?: Request, allowed: readonly Role[] = STAFF_ROLES): Promise<AuthUser> {
  // Hanya untuk development lokal tanpa login. Tidak pernah aktif di production.
  if (process.env.NODE_ENV !== "production" && process.env.BOOKS_DEV_BYPASS_AUTH === "true") {
    return { id: "dev-bypass", role: "ADMIN" };
  }

  const user = await getCurrentUser();
  if (!user) throw new AppError(401, "Anda belum login atau sesi sudah berakhir.");
  if (!allowed.includes(user.role as Role)) {
    throw new AppError(403, "Anda tidak memiliki akses untuk tindakan ini.");
  }
  return { id: user.userId, role: user.role as Role };
}
