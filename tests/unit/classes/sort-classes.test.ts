import { describe, expect, it } from "vitest";
import { compareClassItems } from "@/features/classes/utils/sort-classes";

describe("compareClassItems", () => {
  it("mendahulukan kelas aktif di atas kelas nonaktif", () => {
    const items = [
      { name: "1A", academicYear: "2026/2027", isActive: false },
      { name: "9A", academicYear: "2026/2027", isActive: true },
    ];

    const sorted = [...items].sort(compareClassItems);
    expect(sorted.map((c) => c.name)).toEqual(["9A", "1A"]);
  });

  it("mendahulukan tahun ajaran terbaru pada status yang sama", () => {
    const items = [
      { name: "1A", academicYear: "2025/2026", isActive: true },
      { name: "1A", academicYear: "2026/2027", isActive: true },
    ];

    const sorted = [...items].sort(compareClassItems);
    expect(sorted.map((c) => c.academicYear)).toEqual([
      "2026/2027",
      "2025/2026",
    ]);
  });

  it("mengurutkan angka Arab, angka Romawi, dan huruf rombel dari terkecil", () => {
    const items = [
      { name: "IX-A", academicYear: "2026/2027", isActive: true },
      { name: "VII B", academicYear: "2026/2027", isActive: true },
      { name: "10A", academicYear: "2026/2027", isActive: true },
      { name: "1B", academicYear: "2026/2027", isActive: true },
      { name: "VII A", academicYear: "2026/2027", isActive: true },
      { name: "1A", academicYear: "2026/2027", isActive: true },
      { name: "VIII A", academicYear: "2026/2027", isActive: true },
    ];

    const sorted = [...items].sort(compareClassItems);
    expect(sorted.map((c) => c.name)).toEqual([
      "1A",
      "1B",
      "VII A",
      "VII B",
      "VIII A",
      "IX-A",
      "10A",
    ]);
  });

  it("tidak salah membaca kata MI, MTs, atau IPA sebagai angka Romawi", () => {
    const items = [
      { name: "Kelas VII B MTs", academicYear: "2026/2027", isActive: true },
      { name: "1 B MI", academicYear: "2026/2027", isActive: true },
      { name: "1 A MI", academicYear: "2026/2027", isActive: true },
      { name: "Kelas VII A MTs", academicYear: "2026/2027", isActive: true },
    ];

    const sorted = [...items].sort(compareClassItems);
    expect(sorted.map((c) => c.name)).toEqual([
      "1 A MI",
      "1 B MI",
      "Kelas VII A MTs",
      "Kelas VII B MTs",
    ]);
  });
});