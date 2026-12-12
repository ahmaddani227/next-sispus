import { handle, json } from "@/lib/http/handler";
import { readJson } from "@/lib/http/request";
import { requireApiRole } from "@/lib/auth/guard";
import { shelfInputSchema } from "@/features/shelves/schemas/shelves.schema";
import { createShelf, listShelves } from "@/features/shelves/services/shelves.service";

export async function GET() {
  return handle(async () => {
    await requireApiRole();
    return json({ items: await listShelves() });
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireApiRole();
    return json(await createShelf(shelfInputSchema.parse(await readJson(req))), 201);
  });
}
