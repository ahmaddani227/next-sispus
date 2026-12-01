import { handle, json } from "@/lib/http/handler";
import { readJson } from "@/lib/http/request";
import { requireRole } from "@/lib/auth/require-role";
import { importRequestSchema } from "@/features/books/schemas/import.schema";
import { commitImport, previewImport } from "@/features/books/services/import.service";

export const maxDuration = 60;

export async function POST(req: Request) {
  return handle(async () => {
    await requireRole(req);
    const { rows, dryRun } = importRequestSchema.parse(await readJson(req));
    return json(dryRun ? await previewImport(rows) : await commitImport(rows));
  });
}
