import { handle, json } from "@/lib/http/handler";
import { assertUuid, readJson } from "@/lib/http/request";
import { requireApiRole } from "@/lib/auth/guard";
import { shelfInputSchema } from "@/features/shelves/schemas/shelves.schema";
import { deleteShelf, updateShelf } from "@/features/shelves/services/shelves.service";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  return handle(async () => {
    await requireApiRole();
    const { id } = await params;
    return json(await updateShelf(assertUuid(id, "Rak"), shelfInputSchema.parse(await readJson(req))));
  });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  return handle(async () => {
    await requireApiRole();
    const { id } = await params;
    return json(await deleteShelf(assertUuid(id, "Rak")));
  });
}
