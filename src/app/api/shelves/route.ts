import { handle, json } from "@/lib/http/handler";
import { readJson } from "@/lib/http/request";
import { requireRole } from "@/lib/auth/require-role";
import { shelfInputSchema } from "@/features/shelves/schemas/shelf.schema";
import { createShelf, listShelves } from "@/features/shelves/services/shelves.service";

export async function GET(req: Request) {
  return handle(async () => {
    await requireRole(req);
    return json({ items: await listShelves() });
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireRole(req);
    return json(await createShelf(shelfInputSchema.parse(await readJson(req))), 201);
  });
}
