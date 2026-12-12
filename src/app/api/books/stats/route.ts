import { handle, json } from "@/lib/http/handler";
import { requireApiRole } from "@/lib/auth/guard";
import { getBookStats } from "@/features/books/services/books.service";

export async function GET() {
  return handle(async () => {
    await requireApiRole();
    return json(await getBookStats());
  });
}
