"use server";

import { runAction, type ActionResult } from "@/lib/action-result";
import { bookQuerySchema } from "@/features/books/schemas/books.schema";
import { listBooks } from "@/features/books/services/books.service";
import type { BookListParams, BookSummary, Paginated } from "@/features/books/types/books.types";
import { getCatalogStats, listCatalogShelves, type CatalogShelf } from "../services/catalog.service";

export async function getCatalogBooksAction(
  params: BookListParams = {},
): Promise<ActionResult<Paginated<BookSummary>>> {
  return runAction(async () => {
    const query = bookQuerySchema.parse({
      ...params,
      pageSize: params.pageSize ?? 12,
    });
    return listBooks({ ...query, status: "active" });
  });
}

export async function getCatalogStatsAction(): Promise<
  ActionResult<{ titles: number; copies: number; available: number; borrowed: number }>
> {
  return runAction(async () => getCatalogStats());
}

export async function getCatalogShelvesAction(): Promise<ActionResult<CatalogShelf[]>> {
  return runAction(async () => listCatalogShelves());
}
