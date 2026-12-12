"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { emitRefresh, subscribeRefresh } from "@/lib/client-refresh";
import {
  addBookCopiesAction,
  createBookAction,
  deleteBookAction,
  deleteBookCopyAction,
  getBookDetailAction,
  getBooksAction,
  getBookStatsAction,
  setBookActiveAction,
  setCopyStatusAction,
  updateBookAction,
} from "../actions/books.actions";
import type {
  BookDetail,
  BookListParams,
  BookPayload,
  BookStats,
  BookSummary,
  ManualCopyStatus,
  Paginated,
} from "../types/books.types";

export function useBooks(params: BookListParams) {
  const [data, setData] = useState<Paginated<BookSummary> | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [tick, setTick] = useState(0);
  const reqIdRef = useRef(0);

  const refetch = useCallback(() => setTick((n) => n + 1), []);
  useEffect(() => subscribeRefresh("books", refetch), [refetch]);

  const { q, shelfId, availability, status, page, pageSize } = params;

  useEffect(() => {
    const reqId = ++reqIdRef.current;
    setIsFetching(true);
    getBooksAction({ q, shelfId, availability, status, page, pageSize }).then((res) => {
      if (reqId !== reqIdRef.current) return;
      if (res.success) {
        setData(res.data);
        setError(null);
      } else {
        setError(new Error(res.error));
      }
      setIsLoading(false);
      setIsFetching(false);
    });
  }, [q, shelfId, availability, status, page, pageSize, tick]);

  return { data, isLoading, isFetching, isError: Boolean(error), error, refetch };
}

export function useBook(id: string | null) {
  const [data, setData] = useState<BookDetail | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [tick, setTick] = useState(0);
  const reqIdRef = useRef(0);

  const refetch = useCallback(() => setTick((n) => n + 1), []);
  useEffect(() => subscribeRefresh("books", refetch), [refetch]);

  useEffect(() => {
    if (!id) {
      setData(undefined);
      setIsLoading(false);
      setError(null);
      return;
    }
    const reqId = ++reqIdRef.current;
    setIsLoading(true);
    getBookDetailAction(id).then((res) => {
      if (reqId !== reqIdRef.current) return;
      if (res.success) {
        setData(res.data);
        setError(null);
      } else {
        setError(new Error(res.error));
      }
      setIsLoading(false);
    });
  }, [id, tick]);

  return { data, isLoading, isError: Boolean(error), error, refetch };
}

export function useBookStats() {
  const [data, setData] = useState<BookStats | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [tick, setTick] = useState(0);

  const refetch = useCallback(() => setTick((n) => n + 1), []);
  useEffect(() => subscribeRefresh("books", refetch), [refetch]);

  useEffect(() => {
    let active = true;
    getBookStatsAction().then((res) => {
      if (!active) return;
      if (res.success) {
        setData(res.data);
        setError(null);
      } else {
        setError(new Error(res.error));
      }
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, [tick]);

  return { data, isLoading, isError: Boolean(error), error, refetch };
}

export function useCreateBook() {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(
    async (data: BookPayload & { initialCopies: number; isActive?: boolean }) => {
      setIsPending(true);
      try {
        const res = await createBookAction(data);
        if (!res.success) {
          toast.error(res.error);
          throw new Error(res.error);
        }
        toast.success("Buku berhasil ditambahkan");
        emitRefresh("books", "shelves", "catalog");
        return res.data;
      } finally {
        setIsPending(false);
      }
    },
    [],
  );

  return { mutateAsync, isPending };
}

export function useUpdateBook() {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(async ({ id, data }: { id: string; data: BookPayload }) => {
    setIsPending(true);
    try {
      const res = await updateBookAction(id, data);
      if (!res.success) {
        toast.error(res.error);
        throw new Error(res.error);
      }
      toast.success("Buku berhasil diperbarui");
      emitRefresh("books", "shelves", "catalog");
      return res.data;
    } finally {
      setIsPending(false);
    }
  }, []);

  return { mutateAsync, isPending };
}

export function useDeleteBook() {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(async (id: string) => {
    setIsPending(true);
    try {
      const res = await deleteBookAction(id);
      if (!res.success) {
        toast.error(res.error);
        throw new Error(res.error);
      }
      toast.success("Buku dihapus");
      emitRefresh("books", "shelves", "catalog");
      return res.data;
    } finally {
      setIsPending(false);
    }
  }, []);

  return { mutateAsync, isPending };
}

export function useAddCopies() {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(
    async ({ id, data }: { id: string; data: { count?: number; copyCode?: string | null } }) => {
      setIsPending(true);
      try {
        const res = await addBookCopiesAction(id, data);
        if (!res.success) {
          toast.error(res.error);
          throw new Error(res.error);
        }
        toast.success(`${res.data.length} eksemplar ditambahkan`);
        emitRefresh("books", "catalog");
        return res.data;
      } finally {
        setIsPending(false);
      }
    },
    [],
  );

  return { mutateAsync, isPending };
}

export function useSetCopyStatus() {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(
    async ({ copyId, status }: { copyId: string; status: ManualCopyStatus }) => {
      setIsPending(true);
      try {
        const res = await setCopyStatusAction(copyId, status);
        if (!res.success) {
          toast.error(res.error);
          throw new Error(res.error);
        }
        toast.success("Status eksemplar diperbarui");
        emitRefresh("books", "catalog");
        return res.data;
      } finally {
        setIsPending(false);
      }
    },
    [],
  );

  const mutate = useCallback(
    (vars: { copyId: string; status: ManualCopyStatus }) => {
      mutateAsync(vars).catch(() => undefined);
    },
    [mutateAsync],
  );

  return { mutate, mutateAsync, isPending };
}

export function useDeleteCopy() {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(async (copyId: string) => {
    setIsPending(true);
    try {
      const res = await deleteBookCopyAction(copyId);
      if (!res.success) {
        toast.error(res.error);
        throw new Error(res.error);
      }
      toast.success(`Eksemplar ${res.data.copyCode} berhasil dihapus`);
      emitRefresh("books", "catalog");
      return res.data;
    } finally {
      setIsPending(false);
    }
  }, []);

  return { mutateAsync, isPending };
}

export function useSetBookActive() {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(async ({ id, active }: { id: string; active: boolean }) => {
    setIsPending(true);
    try {
      const res = await setBookActiveAction(id, active);
      if (!res.success) {
        toast.error(res.error);
        throw new Error(res.error);
      }
      toast.success(
        res.data.isActive ? "Buku diaktifkan kembali" : "Buku dinonaktifkan dari sirkulasi",
      );
      emitRefresh("books", "catalog");
      return res.data;
    } finally {
      setIsPending(false);
    }
  }, []);

  return { mutateAsync, isPending };
}
