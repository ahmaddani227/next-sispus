"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { subscribeRefresh } from "@/lib/client-refresh";
import type { BookListParams, BookSummary, Paginated } from "@/features/books/types/books.types";
import {
  getCatalogBooksAction,
  getCatalogShelvesAction,
  getCatalogStatsAction,
} from "../actions/catalog.actions";
import type { CatalogShelf } from "../services/catalog.service";

export function useCatalogBooks(params: BookListParams) {
  const [data, setData] = useState<Paginated<BookSummary> | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [tick, setTick] = useState(0);
  const reqIdRef = useRef(0);

  const refetch = useCallback(() => setTick((n) => n + 1), []);
  useEffect(() => subscribeRefresh("catalog", refetch), [refetch]);

  const { q, shelfId, availability, status, page, pageSize } = params;

  useEffect(() => {
    const reqId = ++reqIdRef.current;
    setIsFetching(true);
    getCatalogBooksAction({ q, shelfId, availability, status, page, pageSize }).then((res) => {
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

export function useCatalogStats() {
  const [data, setData] = useState<
    { titles: number; copies: number; available: number; borrowed: number } | undefined
  >(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [tick, setTick] = useState(0);

  const refetch = useCallback(() => setTick((n) => n + 1), []);
  useEffect(() => subscribeRefresh("catalog", refetch), [refetch]);

  useEffect(() => {
    let active = true;
    getCatalogStatsAction().then((res) => {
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

export function useCatalogShelves() {
  const [data, setData] = useState<CatalogShelf[] | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [tick, setTick] = useState(0);

  const refetch = useCallback(() => setTick((n) => n + 1), []);
  useEffect(() => subscribeRefresh("catalog", refetch), [refetch]);

  useEffect(() => {
    let active = true;
    getCatalogShelvesAction().then((res) => {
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
