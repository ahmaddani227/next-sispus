import { handle, json } from "@/lib/http/handler";
import { assertUuid, readJson } from "@/lib/http/request";
import { requireRole } from "@/lib/auth/require-role";
import { bookActiveSchema } from "@/features/books/schemas/book.schema";
import { setBookActive } from "@/features/books/services/books.service";

type Ctx = { params: Promise<{ id: string }> };

/** Aktifkan / nonaktifkan judul buku dari katalog & sirkulasi. */
export async function PATCH(req: Request, { params }: Ctx) {
  return handle(async () => {
    await requireRole(req);
    const { id } = await params;
    const { active } = bookActiveSchema.parse(await readJson(req));
    return json(await setBookActive(assertUuid(id, "Buku"), active));
  });
}
