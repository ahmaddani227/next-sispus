import { apiFetch } from "@/lib/http/client";

export interface ShelfItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  bookCount: number;
}
export interface ShelfPayload {
  code: string;
  name: string;
  description: string | null;
}

export const shelvesApi = {
  list: () => apiFetch<{ items: ShelfItem[] }>("/api/shelves"),
  create: (d: ShelfPayload) => apiFetch<{ id: string }>("/api/shelves", { method: "POST", json: d }),
  update: (id: string, d: ShelfPayload) => apiFetch<{ id: string }>(`/api/shelves/${id}`, { method: "PUT", json: d }),
  remove: (id: string) => apiFetch<{ deleted: boolean; affectedBooks: number }>(`/api/shelves/${id}`, { method: "DELETE" }),
};
