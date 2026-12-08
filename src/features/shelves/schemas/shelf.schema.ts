import { z } from "zod";

export const shelfInputSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Kode rak wajib diisi")
    .max(50, "Kode maksimal 50 karakter")
    .transform((v) => v.toUpperCase()),
  name: z.string().trim().min(1, "Nama rak wajib diisi").max(100, "Nama maksimal 100 karakter"),
  description: z
    .string()
    .trim()
    .max(1000, "Deskripsi maksimal 1000 karakter")
    .nullish()
    .transform((v) => (v ? v : null)),
});

export type ShelfInput = z.infer<typeof shelfInputSchema>;
