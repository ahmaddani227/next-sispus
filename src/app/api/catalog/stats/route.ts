import { handle, json } from "@/lib/http/handler";
import { getCatalogStats } from "@/features/catalog/services/catalog.service";

export async function GET() {
  return handle(async () => json(await getCatalogStats()));
}
