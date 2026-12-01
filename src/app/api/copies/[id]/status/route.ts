import { handle, json } from "@/lib/http/handler";
import { assertUuid, readJson } from "@/lib/http/request";
import { requireRole } from "@/lib/auth/require-role";
import { copyStatusSchema } from "@/features/books/schemas/book.schema";
import { updateCopyStatus } from "@/features/books/services/books.service";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  return handle(async () => {
    await requireRole(req);
    const { id } = await params;
    const { status } = copyStatusSchema.parse(await readJson(req));
    return json(await updateCopyStatus(assertUuid(id, "Eksemplar"), status));
  });
}
