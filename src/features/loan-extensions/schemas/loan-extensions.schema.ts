import { z } from "zod";

export const createLoanExtensionSchema = z.object({
  loanTransactionDetailId: z
    .string()
    .uuid("ID detail peminjaman tidak valid."),
  extensionDays: z.coerce
    .number({ message: "Durasi perpanjangan harus berupa angka." })
    .int("Durasi harus berupa bilangan bulat.")
    .min(1, "Minimal perpanjangan adalah 1 hari.")
    .max(30, "Maksimal perpanjangan adalah 30 hari."),
  reason: z
    .string()
    .max(500, "Alasan perpanjangan maksimal 500 karakter.")
    .optional(),
});

export const updateLoanExtensionSchema = z.object({
  id: z.string().uuid("ID histori perpanjangan tidak valid."),
  reason: z
    .string()
    .trim()
    .max(500, "Alasan perpanjangan maksimal 500 karakter."),
});

export const deleteLoanExtensionSchema = z.object({
  id: z.string().uuid("ID histori perpanjangan tidak valid."),
});

export type CreateLoanExtensionInput = z.infer<typeof createLoanExtensionSchema>;
export type UpdateLoanExtensionInput = z.infer<typeof updateLoanExtensionSchema>;
export type DeleteLoanExtensionInput = z.infer<typeof deleteLoanExtensionSchema>;
