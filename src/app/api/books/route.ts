import { handle, json } from "@/lib/http/handler";
import { readJson, searchParamsOf } from "@/lib/http/request";
import { requireRole } from "@/lib/auth/require-role";
import { createBookSchema, parseBookQuery } from "@/features/books/schemas/book.schema";
import { createBook, listBooks } from "@/features/books/services/books.service";

export async function GET(req: Request) {
  return handle(async () => {
    await requireRole(req);
    return json(await listBooks(parseBookQuery(searchParamsOf(req))));
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireRole(req);
    const input = createBookSchema.parse(await readJson(req));
    return json(await createBook(input), 201);
  });
}
