"use server";

import { redirect } from "next/navigation";
import { setAuthCookies, clearAuthCookies, getAuthCookies } from "@/lib/auth/cookies";
import { getCurrentUser } from "@/lib/auth/guard";
import { loginSchema, type LoginInput } from "../schemas/login.schema";
import { authenticateUser, revokeUserSession } from "../services/auth.service";

export type AuthActionResult = {
  success: boolean;
  error?: string;
  user?: {
    id: string;
    username: string;
    fullName: string;
    role: string;
  };
};

// Server Action untuk autentikasi login pengguna
export async function loginAction(input: LoginInput): Promise<AuthActionResult> {
  try {
    const parsed = loginSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Data input tidak valid.",
      };
    }

    const { user, accessToken, refreshToken } = await authenticateUser(parsed.data);
    await setAuthCookies(accessToken, refreshToken, parsed.data.rememberMe);

    return { success: true, user };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat memproses login ke sistem.",
    };
  }
}

// Server Action untuk logout pengguna.
export async function logoutAction(): Promise<void> {
  try {
    const { refreshToken } = await getAuthCookies();
    if (refreshToken) {
      await revokeUserSession(refreshToken);
    }
  } catch (error) {
    console.error("Gagal mencabut sesi di database saat logout:", error);
  } finally {
    await clearAuthCookies();
    redirect("/login");
  }
}

export async function getCurrentUserAction() {
  return getCurrentUser();
}
