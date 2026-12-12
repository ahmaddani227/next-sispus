import { apiFetch, qs } from "@/lib/http/client";
import type { BookListParams, BookSummary, Paginated } from "@/features/books/types/books.types";
import type { CatalogShelf } from "../services/catalog.service";

export type { CatalogShelf };

export const catalogApi = {
  list: (p: BookListParams) => apiFetch<Paginated<BookSummary>>(`/api/catalog${qs({ ...p })}`),
  stats: () => apiFetch<{ titles: number; copies: number; available: number; borrowed: number }>("/api/catalog/stats"),
  shelves: () => apiFetch<{ items: CatalogShelf[] }>("/api/catalog/shelves"),
};
