import { handle, json } from "@/lib/http/handler";
import { searchParamsOf } from "@/lib/http/request";
import { parseBookQuery } from "@/features/books/schemas/books.schema";
import { listBooks } from "@/features/books/services/books.service";

/** PUBLIK — tanpa login (PRD 2.1). Hanya berisi data bibliografi, lokasi rak, dan jumlah eksemplar. */
export async function GET(req: Request) {
  return handle(async () => json(await listBooks({ ...parseBookQuery(searchParamsOf(req), { pageSize: 12 }), status: "active" })));
}
