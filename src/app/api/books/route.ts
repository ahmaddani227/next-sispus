import { handle, json } from "@/lib/http/handler";
import { readJson, searchParamsOf } from "@/lib/http/request";
import { requireApiRole } from "@/lib/auth/guard";
import { createBookSchema, parseBookQuery } from "@/features/books/schemas/books.schema";
import { createBook, listBooks } from "@/features/books/services/books.service";

export async function GET(req: Request) {
  return handle(async () => {
    await requireApiRole();
    return json(await listBooks(parseBookQuery(searchParamsOf(req))));
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireApiRole();
    const input = createBookSchema.parse(await readJson(req));
    return json(await createBook(input), 201);
  });
}
