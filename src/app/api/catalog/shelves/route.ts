import { handle, json } from "@/lib/http/handler";
import { listCatalogShelves } from "@/features/catalog/services/catalog.service";

export async function GET() {
  return handle(async () => json({ items: await listCatalogShelves() }));
}
