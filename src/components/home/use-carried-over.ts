"use client";

import { useEffect, useState } from "react";
import { isStandalone } from "@/lib/device";
import { NO_CAFETERIAS, readStored, storageKeys, writeStored } from "@/lib/local-store";
import { addMissing, parseSlugList } from "@/lib/my-cafeterias";
import { createClient } from "@/lib/supabase/client";

// The slugs this app was installed with, until they have been taken over. The
// icon opens the same address every time, so without the mark a cafeteria
// someone removed would come back.
function waiting(): string[] {
  if (!isStandalone() || readStored(storageKeys.carriedOver, false)) return [];
  return parseSlugList(new URLSearchParams(window.location.search).get("add"));
}

// On the first open, fills the list. True while doing so. Without internet it
// tries again the next time the app opens.
export function useCarriedOver(): boolean {
  const [slugs, setSlugs] = useState(waiting);

  useEffect(() => {
    if (slugs.length === 0) return;
    let cancelled = false;
    void (async () => {
      const { data } = await createClient().from("cafeterias").select("slug, name").in("slug", slugs);
      if (cancelled) return;
      if (data) {
        const found = slugs.flatMap((slug) => data.filter((c) => c.slug === slug));
        writeStored(storageKeys.cafeterias, addMissing(readStored(storageKeys.cafeterias, NO_CAFETERIAS), found));
        writeStored(storageKeys.carriedOver, true);
      }
      setSlugs([]);
    })();
    return () => {
      cancelled = true;
    };
  }, [slugs]);

  return slugs.length > 0;
}
