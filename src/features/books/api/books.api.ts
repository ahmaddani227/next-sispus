import { apiFetch, qs } from "@/lib/http/client";
import type {
  BookCopy,
  BookDetail,
  BookListParams,
  BookStats,
  BookSummary,
  ImportPreview,
  ImportResult,
  ManualCopyStatus,
  Paginated,
} from "../types/books.types";

export interface BookPayload {
  title: string;
  author: string | null;
  edition: string | null;
  publicationYear: number | null;
  shelfId: string | null;
}

export const booksApi = {
  list: (p: BookListParams) => apiFetch<Paginated<BookSummary>>(`/api/books${qs({ ...p })}`),
  stats: () => apiFetch<BookStats>("/api/books/stats"),
  setActive: (id: string, active: boolean) =>
    apiFetch<{ id: string; isActive: boolean }>(`/api/books/${id}/status`, { method: "PATCH", json: { active } }),
  get: (id: string) => apiFetch<BookDetail>(`/api/books/${id}`),
  create: (data: BookPayload & { initialCopies: number; isActive?: boolean }) => apiFetch<{ id: string }>("/api/books", { method: "POST", json: data }),
  update: (id: string, data: BookPayload) => apiFetch<{ id: string }>(`/api/books/${id}`, { method: "PUT", json: data }),
  remove: (id: string) => apiFetch<{ deleted: boolean }>(`/api/books/${id}`, { method: "DELETE" }),
  addCopies: (id: string, data: { count?: number; copyCode?: string | null }) =>
    apiFetch<BookCopy[]>(`/api/books/${id}/copies`, { method: "POST", json: data }),
  setCopyStatus: (copyId: string, status: ManualCopyStatus) =>
    apiFetch<BookCopy>(`/api/copies/${copyId}/status`, { method: "PATCH", json: { status } }),
  importRows: (rows: Record<string, unknown>[], dryRun: boolean) =>
    apiFetch<ImportPreview | ImportResult>("/api/books/import", { method: "POST", json: { rows, dryRun } }),
};
