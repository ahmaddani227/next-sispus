import { handle, json } from "@/lib/http/handler";
import { assertUuid, readJson } from "@/lib/http/request";
import { requireApiRole } from "@/lib/auth/guard";
import { addCopiesSchema } from "@/features/books/schemas/books.schema";
import { addCopies, listCopies } from "@/features/books/services/books.service";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  return handle(async () => {
    await requireApiRole();
    const { id } = await params;
    return json(await listCopies(assertUuid(id, "Buku")));
  });
}

export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    await requireApiRole();
    const { id } = await params;
    const input = addCopiesSchema.parse(await readJson(req));
    return json(await addCopies(assertUuid(id, "Buku"), input), 201);
  });
}
