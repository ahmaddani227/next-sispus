import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  commitStudentImport,
  createStudent,
  getLibraryLoanConfig,
  validateStudentImportRows,
} from "@/features/students/services/students.service";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    systemSetting: {
      findMany: vi.fn(),
    },
    class: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    student: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      createMany: vi.fn(),
    },
  },
}));

describe("student.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getLibraryLoanConfig menggunakan nilai default jika setting database kosong", async () => {
    vi.mocked(prisma.systemSetting.findMany).mockResolvedValue([] as never);

    const config = await getLibraryLoanConfig();
    expect(config).toEqual({
      maxActiveLoans: 2,
      defaultLoanDays: 7,
    });
  });

  it("createStudent menolak NIS yang sudah terdaftar", async () => {
    vi.mocked(prisma.student.findUnique).mockResolvedValue({
      id: "stu-1",
      nis: "202601001",
    } as never);

    await expect(
      createStudent({
        nis: "202601001",
        fullName: "Muhammad Alif",
        classId: null,
        status: "ACTIVE",
      })
    ).rejects.toThrow('Siswa dengan NIS "202601001" sudah terdaftar.');

    expect(prisma.student.create).not.toHaveBeenCalled();
  });

  it("validateStudentImportRows mendeteksi baris valid, duplikat, dan kelas tidak ada", async () => {
    vi.mocked(prisma.student.findMany).mockResolvedValue([
      { nis: "202601099" },
    ] as never);
    vi.mocked(prisma.class.findMany).mockResolvedValue([
      { id: "cls-1a", name: "1A", academicYear: "2026/2027", isActive: true },
    ] as never);

    const preview = await validateStudentImportRows([
      { nis: "202601001", fullName: "Muhammad Alif", className: "1A", status: "ACTIVE" },
      { nis: "202601001", fullName: "Duplikat File", className: "1A", status: "ACTIVE" },
      { nis: "202601099", fullName: "Duplikat DB", className: "1A", status: "ACTIVE" },
      { nis: "202601002", fullName: "Kelas Salah", className: "9Z", status: "ACTIVE" },
      { nis: "202601003", fullName: "Tanpa Kelas", className: "", status: "ACTIVE" },
    ]);

    // Baris 1: Valid
    expect(preview[0]?.isValid).toBe(true);
    expect(preview[0]?.matchedClassId).toBe("cls-1a");

    // Baris 2: Duplikat NIS di file
    expect(preview[1]?.isValid).toBe(false);
    expect(preview[1]?.errors).toContain('NIS "202601001" duplikat di dalam file import.');

    // Baris 3: Duplikat NIS di database
    expect(preview[2]?.isValid).toBe(false);
    expect(preview[2]?.errors).toContain('NIS "202601099" sudah terdaftar di database.');

    // Baris 4: Kelas tidak ditemukan
    expect(preview[3]?.isValid).toBe(false);
    expect(preview[3]?.errors[0]).toContain('Kelas "9Z" tidak ditemukan');

    // Baris 5: Tanpa kelas tetap valid dengan warning
    expect(preview[4]?.isValid).toBe(true);
    expect(preview[4]?.matchedClassId).toBeNull();
    expect(preview[4]?.warnings.length).toBeGreaterThan(0);
  });

  it("commitStudentImport hanya menyimpan baris yang valid dan menghitung baris dilewati", async () => {
    vi.mocked(prisma.student.createMany).mockResolvedValue({ count: 1 } as never);

    const result = await commitStudentImport([
      {
        rowNumber: 2,
        nis: "202601001",
        fullName: "Muhammad Alif",
        className: "1A",
        matchedClassId: "cls-1a",
        status: "ACTIVE",
        isValid: true,
        errors: [],
        warnings: [],
      },
      {
        rowNumber: 3,
        nis: "202601099",
        fullName: "Baris Error",
        className: "1A",
        matchedClassId: "cls-1a",
        status: "ACTIVE",
        isValid: false,
        errors: ["NIS sudah terdaftar"],
        warnings: [],
      },
    ]);

    expect(prisma.student.createMany).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      insertedCount: 1,
      skippedCount: 1,
    });
  });
});