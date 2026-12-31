"use client";

import { useSyncExternalStore } from "react";
import { NO_CAFETERIAS, storageKeys, useStored } from "@/lib/local-store";
import { isIos, isStandalone } from "@/lib/device";

const never = () => () => {};

// The link that makes the site installable. An iPhone gives the installed app
// its own empty storage, so there the link carries the saved cafeterias along.
// Other phones share the browser's storage and need nothing.
export function CustomerManifest() {
  const saved = useStored(storageKeys.cafeterias, NO_CAFETERIAS);
  const carries = useSyncExternalStore(never, () => isIos() && !isStandalone(), () => false);
  const add = carries ? saved.map((c) => c.slug).join(",") : "";

  return <link rel="manifest" href={add ? `/manifest.webmanifest?add=${add}` : "/manifest.webmanifest"} />;
}
