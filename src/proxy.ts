import { NextResponse, type NextRequest } from "next/server";
import { AREA_HEADER, areaForPath } from "@/i18n/locale";
import { refreshSession } from "@/lib/supabase/proxy";

const LOGIN = { staff: "/staff/login", admin: "/admin/login" } as const;
const SIGNED_OUT = new Set<string>([...Object.values(LOGIN), "/staff/signup", "/staff/forgot", "/staff/confirm"]);

// 1. Tags each request with its area (customer / staff / admin) so the i18n
//    config reads that area's language cookie.
// 2. On staff and admin pages, refreshes the session and sends signed-out
//    visitors to the login page. (Pages still check access themselves.)
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const area = areaForPath(pathname);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(AREA_HEADER, area);
  const next = () => NextResponse.next({ request: { headers: requestHeaders } });

  if (area === "customer") return next();

  const { response, userId } = await refreshSession(request, next);
  if (!userId && !SIGNED_OUT.has(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = LOGIN[area];
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/|favicon.ico|manifest.webmanifest|.*\\.[a-z0-9]+$).*)"],
};
