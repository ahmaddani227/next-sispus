"use client";

export type RefreshTopic = "books" | "shelves" | "catalog";

type Listener = () => void;
const listeners = new Map<RefreshTopic, Set<Listener>>();

export function subscribeRefresh(topic: RefreshTopic, listener: Listener): () => void {
  let set = listeners.get(topic);
  if (!set) {
    set = new Set();
    listeners.set(topic, set);
  }
  set.add(listener);
  return () => {
    set?.delete(listener);
  };
}

export function emitRefresh(...topics: RefreshTopic[]): void {
  for (const topic of topics) {
    listeners.get(topic)?.forEach((fn) => fn());
  }
}
