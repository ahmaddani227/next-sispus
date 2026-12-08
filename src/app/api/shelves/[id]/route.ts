import { handle, json } from "@/lib/http/handler";
import { assertUuid, readJson } from "@/lib/http/request";
import { requireRole } from "@/lib/auth/require-role";
import { shelfInputSchema } from "@/features/shelves/schemas/shelf.schema";
import { deleteShelf, updateShelf } from "@/features/shelves/services/shelves.service";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  return handle(async () => {
    await requireRole(req);
    const { id } = await params;
    return json(await updateShelf(assertUuid(id, "Rak"), shelfInputSchema.parse(await readJson(req))));
  });
}

export async function DELETE(req: Request, { params }: Ctx) {
  return handle(async () => {
    await requireRole(req);
    const { id } = await params;
    return json(await deleteShelf(assertUuid(id, "Rak")));
  });
}
