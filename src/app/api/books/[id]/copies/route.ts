import { handle, json } from "@/lib/http/handler";
import { assertUuid, readJson } from "@/lib/http/request";
import { requireRole } from "@/lib/auth/require-role";
import { addCopiesSchema } from "@/features/books/schemas/book.schema";
import { addCopies, listCopies } from "@/features/books/services/books.service";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  return handle(async () => {
    await requireRole(req);
    const { id } = await params;
    return json(await listCopies(assertUuid(id, "Buku")));
  });
}

export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    await requireRole(req);
    const { id } = await params;
    const input = addCopiesSchema.parse(await readJson(req));
    return json(await addCopies(assertUuid(id, "Buku"), input), 201);
  });
}
