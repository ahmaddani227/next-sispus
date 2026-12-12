import { handle, json } from "@/lib/http/handler";
import { listCatalogShelves } from "@/features/home/services/catalog.service";

export async function GET() {
  return handle(async () => json({ items: await listCatalogShelves() }));
}
