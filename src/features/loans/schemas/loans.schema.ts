import { z } from "zod";

export const createLoanSchema = z.object({
  studentId: z.string().uuid("Siswa peminjam wajib dipilih."),
  bookCopyIds: z
    .array(z.string().uuid("ID eksemplar buku tidak valid."))
    .min(1, "Pilih minimal 1 eksemplar buku fisik untuk dipinjam.")
    .max(10, "Jumlah eksemplar per transaksi melebihi batas sistem."),
  durationDays: z.coerce
    .number({ message: "Durasi peminjaman harus berupa angka." })
    .int("Durasi harus berupa bilangan bulat.")
    .min(1, "Minimal durasi peminjaman adalah 1 hari.")
    .max(60, "Maksimal durasi peminjaman adalah 60 hari."),
});

export const updateLoanDetailSchema = z.object({
  detailId: z.string().uuid("ID detail transaksi tidak valid."),
  bookCopyId: z.string().uuid("Eksemplar buku wajib dipilih."),
  dueDateYmd: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal jatuh tempo harus YYYY-MM-DD."),
});

export const returnLoanDetailSchema = z
  .object({
    detailId: z.string().uuid("ID detail transaksi tidak valid."),
    returnCondition: z.enum(["GOOD", "PROBLEM"], {
      message: "Pilih kondisi pengembalian GOOD atau PROBLEM.",
    }),
    problemType: z.enum(["DAMAGED", "LOST"]).nullable().optional(),
    replacementType: z.enum(["REPAIR", "REPLACE_BOOK"]).nullable().optional(),
    description: z
      .string()
      .max(500, "Keterangan maksimal 500 karakter.")
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.returnCondition === "PROBLEM" && !data.problemType) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["problemType"],
        message: "Jenis masalah (DAMAGED atau LOST) wajib dipilih.",
      });
    }
    if (
      data.returnCondition === "PROBLEM" &&
      data.problemType === "DAMAGED" &&
      !data.replacementType
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["replacementType"],
        message: "Tindak lanjut buku rusak (REPAIR atau REPLACE_BOOK) wajib dipilih.",
      });
    }
  });

export const deleteLoanDetailSchema = z.object({
  detailId: z.string().uuid("ID detail transaksi tidak valid."),
});

export const quickCreateStudentSchema = z.object({
  nis: z
    .string()
    .trim()
    .min(3, "NIS minimal 3 karakter.")
    .max(50, "NIS maksimal 50 karakter."),
  fullName: z
    .string()
    .trim()
    .min(3, "Nama lengkap minimal 3 karakter.")
    .max(150, "Nama lengkap maksimal 150 karakter."),
  classId: z
    .string()
    .uuid("ID kelas tidak valid.")
    .optional()
    .or(z.literal("")),
});

export type CreateLoanInput = z.infer<typeof createLoanSchema>;
export type UpdateLoanDetailInput = z.infer<typeof updateLoanDetailSchema>;
export type ReturnLoanDetailInput = z.infer<typeof returnLoanDetailSchema>;
export type DeleteLoanDetailInput = z.infer<typeof deleteLoanDetailSchema>;
export type QuickCreateStudentInput = z.infer<typeof quickCreateStudentSchema>;
