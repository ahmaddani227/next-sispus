import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/app-error";
import { hashPassword } from "@/lib/auth/password";
import { revokeAllUserSessions } from "@/lib/auth/session";
import type { CreatePenggunaInput, UpdatePenggunaInput } from "../schemas/users.schema";
import type { Pengguna } from "../types/users.types";
import { extractInitials, getAvatarColor } from "../utils/user-avatar";

export async function listUsers(currentAdminUserId: string): Promise<Pengguna[]> {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      fullName: true,
      username: true,
      role: true,
      status: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return users.map((user) => ({
    id: user.id,
    nama: user.fullName,
    username: user.username,
    role: user.role,
    status: user.status === "ACTIVE" ? "Aktif" : "Nonaktif",
    createdAt: user.createdAt.toISOString(),
    avatarInitials: extractInitials(user.fullName),
    avatarColor: getAvatarColor(user.role, user.id),
    isSelf: user.id === currentAdminUserId,
  }));
}

export async function createUser(
  input: CreatePenggunaInput,
): Promise<{ id: string; nama: string; username: string }> {
  const { nama, username, password, role } = input;
  const cleanUsername = username.toLowerCase().trim();

  const existing = await prisma.user.findUnique({
    where: { username: cleanUsername },
    select: { id: true },
  });
  if (existing) {
    throw new AppError(
      409,
      `Username "@${cleanUsername}" sudah digunakan oleh akun lain. Silakan gunakan username yang berbeda.`,
    );
  }

  const passwordHash = await hashPassword(password);

  const newUser = await prisma.user.create({
    data: {
      fullName: nama.trim(),
      username: cleanUsername,
      passwordHash,
      role,
      status: "ACTIVE",
    },
    select: { id: true },
  });

  return { id: newUser.id, nama, username: cleanUsername };
}

export async function updateUser(
  input: UpdatePenggunaInput,
): Promise<{ nama: string; username: string }> {
  const { id, nama, username, password, role } = input;
  const cleanUsername = username.toLowerCase().trim();

  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, username: true, fullName: true },
  });
  if (!user) {
    throw new AppError(404, "Pengguna tidak ditemukan dalam sistem.");
  }

  if (user.username !== cleanUsername) {
    const usernameConflict = await prisma.user.findUnique({
      where: { username: cleanUsername },
      select: { id: true },
    });
    if (usernameConflict) {
      throw new AppError(409, `Username "@${cleanUsername}" sudah dipakai oleh akun lain.`);
    }
  }

  let newPasswordHash: string | undefined;
  if (password && password.trim().length > 0) {
    newPasswordHash = await hashPassword(password);
  }

  const updateData = {
    fullName: nama.trim(),
    username: cleanUsername,
    role,
    ...(newPasswordHash ? { passwordHash: newPasswordHash } : {}),
  };

  if (newPasswordHash) {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: updateData,
        select: { id: true },
      });
      await revokeAllUserSessions(id, tx);
    });
  } else {
    await prisma.user.update({
      where: { id },
      data: updateData,
      select: { id: true },
    });
  }

  return { nama, username: cleanUsername };
}

export async function toggleUserStatus(
  id: string,
  currentAdminUserId: string,
): Promise<{ fullName: string; newStatus: "Aktif" | "Nonaktif" }> {
  if (id === currentAdminUserId) {
    throw new AppError(
      400,
      "Anda tidak dapat menonaktifkan akun Anda sendiri yang sedang aktif digunakan.",
    );
  }

  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, fullName: true, status: true },
  });
  if (!user) {
    throw new AppError(404, "Pengguna tidak ditemukan.");
  }

  const nextStatus = user.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

  if (nextStatus === "INACTIVE") {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: { status: nextStatus },
        select: { id: true },
      });
      await revokeAllUserSessions(id, tx);
    });
  } else {
    await prisma.user.update({
      where: { id },
      data: { status: nextStatus },
      select: { id: true },
    });
  }

  return {
    fullName: user.fullName,
    newStatus: nextStatus === "ACTIVE" ? "Aktif" : "Nonaktif",
  };
}

export async function deleteUser(
  id: string,
  currentAdminUserId: string,
): Promise<{ fullName: string; username: string }> {
  if (id === currentAdminUserId) {
    throw new AppError(400, "Anda tidak dapat menghapus akun Anda sendiri.");
  }

  const userWithRelations = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      fullName: true,
      username: true,
      _count: {
        select: {
          processedLoans: true,
          extendedLoans: true,
          verifiedObligations: true,
        },
      },
    },
  });
  if (!userWithRelations) {
    throw new AppError(404, "Pengguna tidak ditemukan.");
  }

  const totalTransactions =
    userWithRelations._count.processedLoans +
    userWithRelations._count.extendedLoans +
    userWithRelations._count.verifiedObligations;

  if (totalTransactions > 0) {
    throw new AppError(
      409,
      `Akun "${userWithRelations.fullName}" tidak dapat dihapus karena tercatat memproses ${totalTransactions} transaksi/aktivitas sirkulasi perpustakaan. Silakan nonaktifkan akun ini agar riwayat data tetap terjaga.`,
    );
  }

  try {
    await prisma.user.delete({ where: { id } });
  } catch (dbErr: unknown) {
    if (
      typeof dbErr === "object" &&
      dbErr !== null &&
      "code" in dbErr &&
      (dbErr as { code?: string }).code === "P2003"
    ) {
      throw new AppError(
        409,
        "Gagal menghapus: Akun ini masih memiliki referensi transaksi aktif di database.",
      );
    }
    throw dbErr;
  }

  return { fullName: userWithRelations.fullName, username: userWithRelations.username };
}
