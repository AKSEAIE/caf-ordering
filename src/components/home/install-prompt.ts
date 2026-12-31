"use client";

import { useSyncExternalStore } from "react";
import { isIos, isStandalone } from "@/lib/device";

// Android browsers offer installation through an event that fires once, early.
type InstallEvent = Event & { prompt: () => Promise<unknown> };
export type InstallWay = "button" | "ios" | null;

let offer: InstallEvent | null = null;
const listeners = new Set<() => void>();

function setOffer(next: InstallEvent | null) {
  offer = next;
  for (const listener of listeners) listener();
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    setOffer(e as InstallEvent);
  });
  window.addEventListener("appinstalled", () => setOffer(null));
}

function currentWay(): InstallWay {
  if (isStandalone()) return null;
  if (offer) return "button";
  // Safari has no event: people do it from the Share menu.
  return isIos() ? "ios" : null;
}

export function useInstallWay(): InstallWay {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    currentWay,
    () => null,
  );
}

// An offer can be used once, whatever the answer.
export async function install() {
  const used = offer;
  await used?.prompt();
  if (offer === used) setOffer(null);
}
