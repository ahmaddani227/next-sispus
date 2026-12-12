"use client";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { booksApi, type BookPayload } from "../api/books.api";
import type { BookListParams, ManualCopyStatus } from "../types/books.types";

export const bookKeys = {
  all: ["books"] as const,
  list: (p: BookListParams) => ["books", "list", p] as const,
  detail: (id: string) => ["books", "detail", id] as const,
};

export function useBooks(params: BookListParams) {
  return useQuery({ queryKey: bookKeys.list(params), queryFn: () => booksApi.list(params), placeholderData: keepPreviousData });
}

export function useBook(id: string | null) {
  return useQuery({ queryKey: bookKeys.detail(id ?? ""), queryFn: () => booksApi.get(id as string), enabled: !!id });
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: bookKeys.all });
}
const onError = (e: Error) => toast.error(e.message);

export function useCreateBook() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (data: BookPayload & { initialCopies: number; isActive?: boolean }) => booksApi.create(data),
    onSuccess: () => {
      toast.success("Buku berhasil ditambahkan");
      invalidate();
    },
    onError,
  });
}

export function useUpdateBook() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: BookPayload }) => booksApi.update(id, data),
    onSuccess: () => {
      toast.success("Buku berhasil diperbarui");
      invalidate();
    },
    onError,
  });
}

export function useDeleteBook() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: string) => booksApi.remove(id),
    onSuccess: () => {
      toast.success("Buku dihapus");
      invalidate();
    },
    onError,
  });
}

export function useAddCopies() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { count?: number; copyCode?: string | null } }) => booksApi.addCopies(id, data),
    onSuccess: (copies) => {
      toast.success(`${copies.length} eksemplar ditambahkan`);
      invalidate();
    },
    onError,
  });
}

export function useSetCopyStatus() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ copyId, status }: { copyId: string; status: ManualCopyStatus }) => booksApi.setCopyStatus(copyId, status),
    onSuccess: () => {
      toast.success("Status eksemplar diperbarui");
      invalidate();
    },
    onError,
  });
}

export function useBookStats() {
  return useQuery({ queryKey: [...bookKeys.all, "stats"] as const, queryFn: () => booksApi.stats() });
}

export function useSetBookActive() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => booksApi.setActive(id, active),
    onSuccess: (r) => {
      toast.success(r.isActive ? "Buku diaktifkan kembali" : "Buku dinonaktifkan dari sirkulasi");
      invalidate();
    },
    onError,
  });
}
