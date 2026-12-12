"use client";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { catalogApi } from "../api/catalog.api";
import type { BookListParams } from "@/features/books/types/books.types";

export const useCatalogBooks = (p: BookListParams) =>
  useQuery({ queryKey: ["catalog", "list", p], queryFn: () => catalogApi.list(p), placeholderData: keepPreviousData });
export const useCatalogStats = () => useQuery({ queryKey: ["catalog", "stats"], queryFn: catalogApi.stats });
export const useCatalogShelves = () =>
  useQuery({ queryKey: ["catalog", "shelves"], queryFn: async () => (await catalogApi.shelves()).items });
