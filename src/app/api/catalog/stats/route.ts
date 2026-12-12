import { handle, json } from "@/lib/http/handler";
import { getCatalogStats } from "@/features/home/services/catalog.service";

export async function GET() {
  return handle(async () => json(await getCatalogStats()));
}
