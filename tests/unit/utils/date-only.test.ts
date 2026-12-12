import { describe, it, expect, vi, afterEach } from "vitest";
import {
  parseYmd,
  toYmd,
  addDays,
  diffInDays,
  addDaysYmd,
  formatYmd,
  todayDateOnly,
} from "@/utils/date-only";

afterEach(() => vi.useRealTimers());

describe("parseYmd & toYmd", () => {
  it("konversi bolak-balik tanpa bergeser hari", () => {
    expect(toYmd(parseYmd("2024-01-15"))).toBe("2024-01-15");
  });
});

describe("addDays", () => {
  it("melewati pergantian bulan", () => {
    expect(toYmd(addDays(parseYmd("2024-01-31"), 1))).toBe("2024-02-01");
  });
  it("bisa mengurangi hari", () => {
    expect(toYmd(addDays(parseYmd("2024-03-01"), -1))).toBe("2024-02-29");
  });
});

describe("addDaysYmd", () => {
  it("memperhitungkan tahun kabisat", () => {
    expect(addDaysYmd("2024-02-28", 2)).toBe("2024-03-01");
  });
});

describe("diffInDays", () => {
  it("positif jika a lebih akhir dari b", () => {
    expect(diffInDays(parseYmd("2024-01-20"), parseYmd("2024-01-15"))).toBe(5);
  });
  it("0 untuk tanggal sama", () => {
    expect(diffInDays(parseYmd("2024-01-15"), parseYmd("2024-01-15"))).toBe(0);
  });
  it("negatif jika a lebih awal dari b", () => {
    expect(diffInDays(parseYmd("2024-01-10"), parseYmd("2024-01-15"))).toBe(-5);
  });
});

describe("formatYmd", () => {
  it("bulan penuh secara default", () => {
    expect(formatYmd("2024-01-15")).toBe("15 Januari 2024");
  });
  it("bulan singkat jika diminta", () => {
    expect(formatYmd("2024-01-15", { shortMonth: true })).toBe("15 Jan 2024");
  });
  it("'-' untuk nilai kosong", () => {
    expect(formatYmd(null)).toBe("-");
    expect(formatYmd(undefined)).toBe("-");
  });
});

describe("todayDateOnly (zona WIB)", () => {
  it("23:00 WIB masih di hari yang sama", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2024-01-15T16:00:00Z"));
    expect(toYmd(todayDateOnly())).toBe("2024-01-15");
  });
  it("01:00 WIB sudah hari berikutnya", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2024-01-15T18:00:00Z"));
    expect(toYmd(todayDateOnly())).toBe("2024-01-16");
  });
});

describe("Aturan perhitungan skorsing keterlambatan", () => {
  const due = parseYmd("2024-09-10");
  const ret = parseYmd("2024-09-13");

  it("late_days = return_date - due_date", () => {
    expect(diffInDays(ret, due)).toBe(3);
  });
  it("tidak telat jika tepat waktu (max 0)", () => {
    expect(Math.max(0, diffInDays(due, due))).toBe(0);
  });
  it("skorsing 13-15 September, boleh pinjam 16 September", () => {
    const lateDays = diffInDays(ret, due);
    const start = toYmd(ret);
    const end = addDaysYmd(start, lateDays - 1);
    expect(start).toBe("2024-09-13");
    expect(end).toBe("2024-09-15");
    expect(addDaysYmd(end, 1)).toBe("2024-09-16");
  });
});