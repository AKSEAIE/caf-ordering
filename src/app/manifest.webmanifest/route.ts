import type { NextRequest } from "next/server";
import { manifestResponse } from "@/lib/manifest";
import { parseSlugList } from "@/lib/my-cafeterias";
import en from "@/messages/en.json";

// ?add=al-noor,karak-corner makes the installed app open with those
// cafeterias (see components/home/customer-manifest.tsx).
export function GET(request: NextRequest) {
  const name = en.common.appName;
  const slugs = parseSlugList(request.nextUrl.searchParams.get("add"));
  const start_url = slugs.length > 0 ? `/?add=${slugs.join(",")}` : "/";
  return manifestResponse({ id: "/", name, short_name: name, start_url, scope: "/" });
}
