"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { shelvesApi, type ShelfPayload } from "../api/shelves.api";

export const shelfKeys = { all: ["shelves"] as const };

export function useShelves() {
  return useQuery({ queryKey: shelfKeys.all, queryFn: async () => (await shelvesApi.list()).items });
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: shelfKeys.all });
    qc.invalidateQueries({ queryKey: ["books"] }); // rak berubah → daftar buku ikut segar
  };
}
const onError = (e: Error) => toast.error(e.message);

export function useSaveShelf() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, data }: { id: string | null; data: ShelfPayload }) => (id ? shelvesApi.update(id, data) : shelvesApi.create(data)),
    onSuccess: (_r, v) => {
      toast.success(v.id ? "Rak diperbarui" : "Rak ditambahkan");
      invalidate();
    },
    onError,
  });
}

export function useDeleteShelf() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: string) => shelvesApi.remove(id),
    onSuccess: (r) => {
      toast.success(r.affectedBooks ? `Rak dihapus. ${r.affectedBooks} buku kini tanpa rak.` : "Rak dihapus");
      invalidate();
    },
    onError,
  });
}
