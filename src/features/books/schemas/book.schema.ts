import { z } from "zod";
import { MANUAL_COPY_STATUSES } from "../types";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maksimal ${max} karakter`)
    .nullish()
    .transform((v) => (v ? v : null));

export const bookInputSchema = z.object({
  title: z.string().trim().min(1, "Judul wajib diisi").max(500, "Judul maksimal 500 karakter"),
  author: optionalText(255),
  edition: optionalText(100),
  publicationYear: z
    .number()
    .int("Tahun harus bilangan bulat")
    .min(1000, "Tahun minimal 1000")
    .max(9999, "Tahun maksimal 9999")
    .nullish()
    .transform((v) => v ?? null),
  shelfId: z
    .string()
    .uuid("Rak tidak valid")
    .nullish()
    .transform((v) => v ?? null),
});

export const createBookSchema = bookInputSchema.extend({
  initialCopies: z.number().int().min(0, "Minimal 0").max(100, "Maksimal 100 eksemplar sekali buat").default(0),
  /** false = disimpan sebagai draf (tidak tampil di katalog & tidak bisa dipinjam). */
  isActive: z.boolean().default(true),
});

export const addCopiesSchema = z.object({
  count: z.number().int().min(1, "Minimal 1").max(100, "Maksimal 100 eksemplar sekali tambah").default(1),
  copyCode: z
    .string()
    .trim()
    .max(100, "Kode maksimal 100 karakter")
    .nullish()
    .transform((v) => (v ? v : null)),
});

export const bookActiveSchema = z.object({ active: z.boolean({ error: "Status aktif wajib diisi" }) });

export const copyStatusSchema = z.object({
  status: z.enum(MANUAL_COPY_STATUSES),
});

export const bookQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  shelfId: z.string().uuid("Filter rak tidak valid").optional(),
  availability: z.enum(["all", "available"]).default("all"),
  status: z.enum(["all", "active", "inactive"]).default("all"),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});

export type BookInput = z.infer<typeof bookInputSchema>;
export type CreateBookInput = z.infer<typeof createBookSchema>;
export type AddCopiesInput = z.infer<typeof addCopiesSchema>;
export type BookQuery = z.infer<typeof bookQuerySchema>;

export function parseBookQuery(sp: URLSearchParams, defaults?: { pageSize?: number }): BookQuery {
  const num = (k: string) => {
    const v = sp.get(k);
    return v === null || v === "" ? undefined : Number(v);
  };
  return bookQuerySchema.parse({
    q: sp.get("q") || undefined,
    shelfId: sp.get("shelfId") || undefined,
    availability: sp.get("availability") || undefined,
    status: sp.get("status") || undefined,
    page: num("page"),
    pageSize: num("pageSize") ?? defaults?.pageSize,
  });
}
