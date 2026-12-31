import { manifestResponse } from "@/lib/manifest";

export const dynamic = "force-static";

export function GET() {
  return manifestResponse({ id: "/staff", name: "Cafeteria Orders", short_name: "Orders", start_url: "/staff", scope: "/staff" });
}
