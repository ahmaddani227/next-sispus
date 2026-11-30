import { z } from "zod";

export const resolveObligationSchema = z.object({
  obligationId: z.uuid({ message: "ID kewajiban tidak valid." }),
  verificationNotes: z
    .string()
    .trim()
    .max(500, "Catatan verifikasi maksimal 500 karakter.")
    .optional(),
  /** Wajib untuk kewajiban REPLACE_BOOK (divalidasi di action sesuai tipe). */
  newCopyCode: z
    .string()
    .trim()
    .min(1, "Kode eksemplar pengganti wajib diisi.")
    .max(100, "Kode eksemplar maksimal 100 karakter.")
    .optional(),
});

export type ResolveObligationInput = z.input<typeof resolveObligationSchema>;
