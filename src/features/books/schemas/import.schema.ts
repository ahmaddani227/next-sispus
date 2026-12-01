import { z } from "zod";

export const MAX_IMPORT_ROWS = 10000;

export const importRequestSchema = z.object({
  rows: z
    .array(z.record(z.string(), z.unknown()))
    .min(1, "File tidak berisi baris data")
    .max(MAX_IMPORT_ROWS, `Maksimal ${MAX_IMPORT_ROWS} baris per import`),
  /** true = hanya preview/validasi, tidak menyimpan apa pun. */
  dryRun: z.boolean(),
});

export type ImportRequest = z.infer<typeof importRequestSchema>;
