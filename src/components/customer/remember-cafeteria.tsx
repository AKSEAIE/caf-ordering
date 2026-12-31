"use client";

import { useEffect } from "react";
import { NO_CAFETERIAS, readStored, storageKeys, writeStored } from "@/lib/local-store";
import { saveCafeteria } from "@/lib/my-cafeterias";

// Opening a cafeteria's page is what adds it to "My cafeterias".
export function RememberCafeteria({ slug, name }: { slug: string; name: string }) {
  useEffect(() => {
    writeStored(storageKeys.cafeterias, saveCafeteria(readStored(storageKeys.cafeterias, NO_CAFETERIAS), { slug, name }));
  }, [slug, name]);
  return null;
}
