import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/guard";
import type { TokenPayload } from "@/lib/auth/token";
import type { Prisma } from "@prisma-client";
import {
  DEFAULT_CIRCULATION_SETTINGS,
  dateToYmd,
  formatIndonesianYmd,
  getJakartaTodayYmd,
  ymdToUtcDate,
  type CirculationSettings,
} from "./circulation-utils";

export * from "./circulation-utils";

export type DbClient = typeof prisma | Prisma.TransactionClient;

/**
 * Memastikan Server Action dipanggil oleh pengguna berstatus ACTIVE dengan role ADMIN atau PETUGAS.
 */
export async function requireStaffSession(): Promise<TokenPayload> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    throw new Error("Sesi login Anda telah berakhir. Silakan login kembali.");
  }

  if (currentUser.role !== "ADMIN" && currentUser.role !== "PETUGAS") {
    throw new Error("Anda tidak memiliki hak akses untuk operasi sirkulasi ini.");
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: currentUser.userId },
    select: { id: true, status: true, role: true, fullName: true, username: true },
  });

  if (!dbUser || dbUser.status !== "ACTIVE") {
    throw new Error("Akun petugas tidak ditemukan atau telah dinonaktifkan.");
  }

  return {
    userId: dbUser.id,
    username: dbUser.username,
    fullName: dbUser.fullName,
    role: dbUser.role,
  };
}

const CIRCULATION_SETTING_KEYS: Array<keyof CirculationSettings> = [
  "MAX_ACTIVE_LOANS",
  "DEFAULT_LOAN_DAYS",
  "MAX_LOAN_EXTENSIONS",
  "DEFAULT_EXTENSION_DAYS",
];

/**
 * Mengambil konfigurasi sirkulasi dari tabel system_settings secara dinamis.
 */
export async function getCirculationSettings(
  db: DbClient = prisma
): Promise<CirculationSettings> {
  const records = await db.systemSetting.findMany({
    where: {
      settingKey: { in: CIRCULATION_SETTING_KEYS },
    },
    select: {
      settingKey: true,
      value: true,
    },
  });

  const map = new Map<string, string>();
  for (const r of records) {
    map.set(r.settingKey, r.value);
  }

  const parseIntSetting = (
    key: keyof CirculationSettings,
    fallback: number
  ): number => {
    const raw = map.get(key);
    if (!raw) return fallback;
    const parsed = parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
  };

  return {
    MAX_ACTIVE_LOANS: Math.max(
      1,
      parseIntSetting("MAX_ACTIVE_LOANS", DEFAULT_CIRCULATION_SETTINGS.MAX_ACTIVE_LOANS)
    ),
    DEFAULT_LOAN_DAYS: Math.max(
      1,
      parseIntSetting("DEFAULT_LOAN_DAYS", DEFAULT_CIRCULATION_SETTINGS.DEFAULT_LOAN_DAYS)
    ),
    MAX_LOAN_EXTENSIONS: parseIntSetting(
      "MAX_LOAN_EXTENSIONS",
      DEFAULT_CIRCULATION_SETTINGS.MAX_LOAN_EXTENSIONS
    ),
    DEFAULT_EXTENSION_DAYS: Math.max(
      1,
      parseIntSetting(
        "DEFAULT_EXTENSION_DAYS",
        DEFAULT_CIRCULATION_SETTINGS.DEFAULT_EXTENSION_DAYS
      )
    ),
  };
}

export interface StudentEligibilitySummary {
  studentId: string;
  isStudentActive: boolean;
  activeLoansCount: number;
  maxActiveLoans: number;
  activeSanctionsCount: number;
  latestSanctionEndDateYmd: string | null;
  pendingObligationsCount: number;
  canBorrow: boolean;
  blockReasons: string[];
}

/** Sinkronkan sanksi kadaluarsa lalu periksa kelayakan pinjam siswa. */
export async function syncAndAssessStudentEligibility(
  db: DbClient,
  studentId: string,
  maxActiveLoans: number,
  todayYmd: string = getJakartaTodayYmd()
): Promise<StudentEligibilitySummary> {
  const todayDate = ymdToUtcDate(todayYmd);

  await db.sanction.updateMany({
    where: {
      studentId,
      status: "ACTIVE",
      endDate: { lt: todayDate },
    },
    data: {
      status: "COMPLETED",
    },
  });

  const [student, activeLoansCount, activeSanctions, pendingObligationsCount] =
    await Promise.all([
      db.student.findUnique({
        where: { id: studentId },
        select: { id: true, status: true },
      }),
      db.loanTransactionDetail.count({
        where: {
          status: "BORROWED",
          loanTransaction: { studentId },
        },
      }),
      db.sanction.findMany({
        where: {
          studentId,
          status: "ACTIVE",
          endDate: { gte: todayDate },
        },
        select: { endDate: true },
        orderBy: { endDate: "desc" },
      }),
      db.replacementObligation.count({
        where: {
          studentId,
          status: "PENDING",
        },
      }),
    ]);

  const blockReasons: string[] = [];
  const isStudentActive = student?.status === "ACTIVE";
  if (!student) {
    blockReasons.push("Data siswa tidak ditemukan.");
  } else if (!isStudentActive) {
    blockReasons.push("Status siswa saat ini INACTIVE (tidak aktif).");
  }

  const activeSanctionsCount = activeSanctions.length;
  const latestSanctionEndDateYmd =
    activeSanctionsCount > 0 ? dateToYmd(activeSanctions[0].endDate) : null;

  if (activeSanctionsCount > 0 && latestSanctionEndDateYmd) {
    blockReasons.push(
      `Siswa sedang menjalani skorsing keterlambatan hingga ${formatIndonesianYmd(
        latestSanctionEndDateYmd
      )}.`
    );
  }

  if (pendingObligationsCount > 0) {
    blockReasons.push(
      `Siswa memiliki ${pendingObligationsCount} kewajiban perbaikan/penggantian buku berstatus PENDING.`
    );
  }

  if (activeLoansCount >= maxActiveLoans) {
    blockReasons.push(
      `Kuota peminjaman aktif sudah penuh (${activeLoansCount}/${maxActiveLoans} buku).`
    );
  }

  return {
    studentId,
    isStudentActive,
    activeLoansCount,
    maxActiveLoans,
    activeSanctionsCount,
    latestSanctionEndDateYmd,
    pendingObligationsCount,
    canBorrow: blockReasons.length === 0,
    blockReasons,
  };
}
