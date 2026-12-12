import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth/password";
import { generateAccessToken, generateRefreshToken } from "@/lib/auth/token";
import { createSession, revokeSession } from "@/lib/auth/session";
import { AppError } from "@/lib/app-error";
import type { LoginInput } from "../schemas/login.schema";

export interface AuthenticatedUser {
  id: string;
  username: string;
  fullName: string;
  role: string;
}

export interface AuthenticateResult {
  user: AuthenticatedUser;
  accessToken: string;
  refreshToken: string;
}

export async function authenticateUser(input: LoginInput): Promise<AuthenticateResult> {
  const cleanUsername = input.username.toLowerCase().trim();

  const user = await prisma.user.findUnique({
    where: { username: cleanUsername },
    select: {
      id: true,
      username: true,
      fullName: true,
      role: true,
      status: true,
      passwordHash: true,
    },
  });

  if (!user) {
    throw new AppError(401, "Username atau kata sandi tidak sesuai.");
  }

  if (user.status !== "ACTIVE") {
    throw new AppError(403, "Akun Anda dinonaktifkan. Silakan hubungi Administrator.");
  }

  const isPasswordValid = await verifyPassword(input.password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError(401, "Username atau kata sandi tidak sesuai.");
  }

  const accessToken = generateAccessToken({
    userId: user.id,
    username: user.username,
    fullName: user.fullName,
    role: user.role,
  });

  const refreshToken = generateRefreshToken();
  await createSession(user.id, refreshToken, input.rememberMe);

  return {
    user: {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
    },
    accessToken,
    refreshToken,
  };
}

export async function revokeUserSession(refreshToken: string): Promise<void> {
  await revokeSession(refreshToken);
}
