import { handle, json } from "@/lib/http/handler";
import { assertUuid, readJson } from "@/lib/http/request";
import { requireRole } from "@/lib/auth/require-role";
import { bookInputSchema } from "@/features/books/schemas/book.schema";
import { deleteBook, getBook, updateBook } from "@/features/books/services/books.service";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  return handle(async () => {
    await requireRole(req);
    const { id } = await params;
    return json(await getBook(assertUuid(id, "Buku")));
  });
}

export async function PUT(req: Request, { params }: Ctx) {
  return handle(async () => {
    await requireRole(req);
    const { id } = await params;
    const input = bookInputSchema.parse(await readJson(req));
    return json(await updateBook(assertUuid(id, "Buku"), input));
  });
}

export async function DELETE(req: Request, { params }: Ctx) {
  return handle(async () => {
    await requireRole(req);
    const { id } = await params;
    return json(await deleteBook(assertUuid(id, "Buku")));
  });
}
