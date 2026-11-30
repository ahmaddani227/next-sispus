import { z } from "zod";

/**
 * Validasi input pengembalian sesuai PRD bagian 6:
 * - condition GOOD    -> problemType & followUp tidak boleh diisi
 * - condition PROBLEM -> problemType wajib (DAMAGED | LOST)
 * - DAMAGED           -> followUp wajib (REPAIR | REPLACE_BOOK)
 * - LOST              -> followUp otomatis REPLACE_BOOK
 */
export const processReturnSchema = z
  .object({
    detailId: z.uuid({ message: "ID peminjaman tidak valid." }),
    condition: z.enum(["GOOD", "PROBLEM"], {
      message: "Kondisi buku wajib dipilih.",
    }),
    problemType: z.enum(["DAMAGED", "LOST"]).optional(),
    followUp: z.enum(["REPAIR", "REPLACE_BOOK"]).optional(),
    notes: z
      .string()
      .trim()
      .max(500, "Catatan maksimal 500 karakter.")
      .optional(),
  })
  .superRefine((val, ctx) => {
    if (val.condition === "GOOD") {
      if (val.problemType || val.followUp) {
        ctx.addIssue({
          code: "custom",
          message: "Buku kondisi baik tidak boleh memiliki jenis masalah.",
          path: ["problemType"],
        });
      }
      return;
    }

    if (!val.problemType) {
      ctx.addIssue({
        code: "custom",
        message: "Pilih jenis masalah: rusak atau hilang.",
        path: ["problemType"],
      });
      return;
    }

    if (val.problemType === "DAMAGED" && !val.followUp) {
      ctx.addIssue({
        code: "custom",
        message: "Pilih tindak lanjut untuk buku rusak: perbaikan atau penggantian.",
        path: ["followUp"],
      });
    }

    if (val.problemType === "LOST" && val.followUp === "REPAIR") {
      ctx.addIssue({
        code: "custom",
        message: "Buku hilang tidak dapat diperbaiki, hanya dapat diganti.",
        path: ["followUp"],
      });
    }
  });

export type ProcessReturnInput = z.input<typeof processReturnSchema>;
