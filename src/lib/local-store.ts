"use client";

import type { PastOrder, SavedCafeteria } from "@/lib/my-cafeterias";
import { useSyncExternalStore } from "react";

// Small JSON store over localStorage that React can subscribe to.
// Customers have no account, so their cart, details and last order live
// on their phone.

const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; value: unknown }>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

// For event handlers and effects; components use useStored.
export function readStored<T>(key: string, fallback: T): T {
  const raw = window.localStorage.getItem(key);
  const cached = cache.get(key);
  if (cached && cached.raw === raw) return cached.value as T;

  let value = fallback;
  if (raw) {
    try {
      value = JSON.parse(raw) as T;
    } catch {
      // Corrupt entry: fall back.
    }
  }
  cache.set(key, { raw, value });
  return value;
}

export function writeStored<T>(key: string, value: T | null) {
  if (value === null) window.localStorage.removeItem(key);
  else window.localStorage.setItem(key, JSON.stringify(value));
  for (const listener of listeners) listener();
}

// `fallback` must be a stable reference (e.g. a module-level constant).
export function useStored<T>(key: string, fallback: T): T {
  return useSyncExternalStore(
    subscribe,
    () => readStored(key, fallback),
    () => fallback,
  );
}

// Stable empty lists for useStored.
export const NO_CAFETERIAS: readonly SavedCafeteria[] = [];
export const NO_ORDERS: readonly PastOrder[] = [];

export const storageKeys = {
  cafeterias: "caf:cafeterias",
  orders: "caf:orders",
  // Set once an installed iPhone app has taken over the browser's list.
  carriedOver: "caf:carried-over",
  // The latest details used anywhere, to fill in a first order at a new cafeteria.
  latestDetails: "caf:details",
  cart: (slug: string) => `caf:${slug}:cart`,
  details: (slug: string) => `caf:${slug}:details`,
  lastOrder: (slug: string) => `caf:${slug}:last-order`,
};
