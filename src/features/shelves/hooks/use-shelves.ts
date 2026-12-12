"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { emitRefresh, subscribeRefresh } from "@/lib/client-refresh";
import {
  createShelfAction,
  deleteShelfAction,
  getShelvesAction,
  updateShelfAction,
} from "../actions/shelves.actions";
import type { ShelfItem, ShelfPayload } from "../types/shelves.types";

export function useShelves() {
  const [data, setData] = useState<ShelfItem[] | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [tick, setTick] = useState(0);

  const refetch = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => subscribeRefresh("shelves", refetch), [refetch]);

  useEffect(() => {
    let active = true;
    setIsLoading((prev) => (data === undefined ? true : prev));
    getShelvesAction().then((res) => {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  return { data, isLoading, isError: Boolean(error), error, refetch };
}

export function useSaveShelf() {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(async ({ id, data }: { id: string | null; data: ShelfPayload }) => {
    setIsPending(true);
    try {
      const res = id ? await updateShelfAction(id, data) : await createShelfAction(data);
      if (!res.success) {
        toast.error(res.error);
        throw new Error(res.error);
      }
      toast.success(id ? "Rak diperbarui" : "Rak ditambahkan");
      emitRefresh("shelves", "books", "catalog");
      return res.data;
    } finally {
      setIsPending(false);
    }
  }, []);

  const mutate = useCallback(
    (vars: { id: string | null; data: ShelfPayload }, opts?: { onSuccess?: () => void; onSettled?: () => void }) => {
      mutateAsync(vars)
        .then(() => opts?.onSuccess?.())
        .catch(() => undefined)
        .finally(() => opts?.onSettled?.());
    },
    [mutateAsync],
  );

  return { mutate, mutateAsync, isPending };
}

export function useDeleteShelf() {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(async (id: string) => {
    setIsPending(true);
    try {
      const res = await deleteShelfAction(id);
      if (!res.success) {
        toast.error(res.error);
        throw new Error(res.error);
      }
      toast.success(
        res.data.affectedBooks
          ? `Rak dihapus. ${res.data.affectedBooks} buku kini tanpa rak.`
          : "Rak dihapus",
      );
      emitRefresh("shelves", "books", "catalog");
      return res.data;
    } finally {
      setIsPending(false);
    }
  }, []);

  const mutate = useCallback(
    (id: string, opts?: { onSuccess?: () => void; onSettled?: () => void }) => {
      mutateAsync(id)
        .then(() => opts?.onSuccess?.())
        .catch(() => undefined)
        .finally(() => opts?.onSettled?.());
    },
    [mutateAsync],
  );

  return { mutate, mutateAsync, isPending };
}
