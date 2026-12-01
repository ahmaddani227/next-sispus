import { handle, json } from "@/lib/http/handler";
import { requireRole } from "@/lib/auth/require-role";
import { getBookStats } from "@/features/books/services/books.service";

export async function GET(req: Request) {
  return handle(async () => {
    await requireRole(req);
    return json(await getBookStats());
  });
}
