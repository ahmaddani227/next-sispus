import { cache } from "react";
import { redirect } from "next/navigation";
import type { UserRole } from "@prisma-client";
import { AppError } from "@/lib/app-error";
import { getAuthCookies, setAuthCookies } from "./cookies";
import { generateAccessToken, verifyAccessToken, TokenPayload } from "./token";
import { validateSession } from "./session";

export const STAFF_ROLES: readonly UserRole[] = ["ADMIN", "PETUGAS"];

export const getCurrentUser = cache(async (): Promise<TokenPayload | null> => {
  const { accessToken, refreshToken } = await getAuthCookies();

  // Cek access token jika masih valid
  if (accessToken) {
    const payload = verifyAccessToken(accessToken);
    if (payload) {
      return payload;
    }
  }

  // Jika access token tidak ada/kadaluarsa, coba refresh via refresh token
  if (refreshToken) {
    const session = await validateSession(refreshToken);
    if (session) {
      const newPayload: TokenPayload = {
        userId: session.user.id,
        username: session.user.username,
        fullName: session.user.fullName,
        role: session.user.role,
      };

      const newAccessToken = generateAccessToken(newPayload);
      // Perbarui cookie access token jika dalam konteks yang mengizinkan mutasi cookie (Action/Route Handler)
      try {
        await setAuthCookies(newAccessToken, refreshToken);
      } catch {
        // Abaikan jika dieksekusi dalam konteks read-only Server Component render
      }

      return newPayload;
    }
  }

  return null;
});

export async function requireAuth(): Promise<TokenPayload> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireRole(allowedRoles: UserRole[]): Promise<TokenPayload> {
  const user = await requireAuth();

  if (!allowedRoles.includes(user.role)) {
    redirect("/dashboard");
  }

  return user;
}

/**
 * Penjaga akses untuk Server Action (melempar AppError 401/403 agar dapat ditangani runAction).
 */
export async function requireActionRole(
  allowedRoles: readonly UserRole[] = STAFF_ROLES,
): Promise<TokenPayload> {
  // Hanya untuk development lokal tanpa login. Tidak pernah aktif di production.
  if (process.env.NODE_ENV !== "production" && process.env.BOOKS_DEV_BYPASS_AUTH === "true") {
    return {
      userId: "dev-bypass",
      username: "dev-bypass",
      fullName: "Dev Bypass",
      role: "ADMIN",
    };
  }

  const user = await getCurrentUser();
  if (!user) {
    throw new AppError(401, "Anda belum login atau sesi sudah berakhir.");
  }
  if (!allowedRoles.includes(user.role)) {
    throw new AppError(403, "Anda tidak memiliki akses untuk tindakan ini.");
  }

  return user;
}
