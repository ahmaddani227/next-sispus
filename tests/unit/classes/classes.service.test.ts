import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  createClass,
  deleteClass,
  getClasses,
  toggleClassStatus,
} from "@/features/classes/services/classes.service";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    class: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

describe("class.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getClasses mengembalikan daftar kelas terurut dari tingkat terkecil", async () => {
    vi.mocked(prisma.class.findMany).mockResolvedValue([
      { id: "2", name: "VII B", academicYear: "2026/2027", isActive: true, _count: { students: 20 } },
      { id: "1", name: "1A", academicYear: "2026/2027", isActive: true, _count: { students: 18 } },
      { id: "3", name: "VII A", academicYear: "2026/2027", isActive: true, _count: { students: 22 } },
    ] as never);

    const result = await getClasses();

    expect(result.total).toBe(3);
    expect(result.data.map((c) => c.name)).toEqual(["1A", "VII A", "VII B"]);
  });

  it("createClass menolak jika nama kelas sudah ada di tahun ajaran yang sama", async () => {
    vi.mocked(prisma.class.findFirst).mockResolvedValue({
      id: "cls-1",
      name: "1A",
      academicYear: "2026/2027",
    } as never);

    await expect(
      createClass({
        name: "1a",
        academicYear: "2026/2027",
        isActive: true,
      })
    ).rejects.toThrow(
      'Kelas "1a" pada tahun ajaran 2026/2027 sudah terdaftar.'
    );

    expect(prisma.class.create).not.toHaveBeenCalled();
  });

  it("createClass menyimpan kelas baru jika belum terdaftar", async () => {
    vi.mocked(prisma.class.findFirst).mockResolvedValue(null as never);
    vi.mocked(prisma.class.create).mockResolvedValue({
      id: "cls-new",
      name: "1A",
      academicYear: "2026/2027",
      isActive: true,
      _count: { students: 0 },
    } as never);

    const created = await createClass({
      name: "1A",
      academicYear: "2026/2027",
      isActive: true,
    });

    expect(prisma.class.create).toHaveBeenCalledTimes(1);
    expect(created.name).toBe("1A");
  });

  it("deleteClass menolak penghapusan jika kelas masih memiliki siswa", async () => {
    vi.mocked(prisma.class.findUnique).mockResolvedValue({
      id: "cls-1",
      name: "1A",
      _count: { students: 10 },
    } as never);

    await expect(deleteClass("cls-1")).rejects.toThrow(
      "Kelas masih memiliki 10 siswa. Nonaktifkan kelas saja atau pindahkan siswa terlebih dahulu."
    );

    expect(prisma.class.delete).not.toHaveBeenCalled();
  });

  it("deleteClass menghapus kelas jika jumlah siswa 0", async () => {
    vi.mocked(prisma.class.findUnique).mockResolvedValue({
      id: "cls-1",
      name: "1A",
      _count: { students: 0 },
    } as never);
    vi.mocked(prisma.class.delete).mockResolvedValue({ id: "cls-1" } as never);

    await deleteClass("cls-1");
    expect(prisma.class.delete).toHaveBeenCalledWith({ where: { id: "cls-1" } });
  });

  it("toggleClassStatus membalik status aktif kelas", async () => {
    vi.mocked(prisma.class.findUnique).mockResolvedValue({
      id: "cls-1",
      isActive: true,
    } as never);
    vi.mocked(prisma.class.update).mockResolvedValue({
      id: "cls-1",
      isActive: false,
    } as never);

    const updated = await toggleClassStatus("cls-1");
    expect(updated.isActive).toBe(false);
  });
});