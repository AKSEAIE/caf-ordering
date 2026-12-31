import { NextResponse, type NextRequest } from "next/server";
import { AREA_HEADER, areaForPath } from "@/i18n/locale";
import { contentSecurityPolicy } from "@/lib/csp";
import { refreshSession } from "@/lib/supabase/proxy";

const LOGIN = { staff: "/staff/login", admin: "/admin/login" } as const;
const SIGNED_OUT = new Set<string>([...Object.values(LOGIN), "/staff/signup", "/staff/forgot", "/staff/confirm"]);

// 1. Tags each request with its area (customer / staff / admin) so the i18n
//    config reads that area's language cookie.
// 2. On staff and admin pages, refreshes the session and sends signed-out
//    visitors to the login page. (Pages still check access themselves.)
// 3. Sets the content security policy. Next.js reads the nonce from the
//    request header and puts it on its own scripts.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const area = areaForPath(pathname);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(AREA_HEADER, area);
  const csp = contentSecurityPolicy(
    btoa(crypto.randomUUID()),
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NODE_ENV === "development",
  );
  requestHeaders.set("Content-Security-Policy", csp);
  const next = () => {
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.headers.set("Content-Security-Policy", csp);
    return response;
  };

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
  matcher: ["/((?!_next/|favicon.ico|.*\\.[a-z0-9]+$).*)"],
};
