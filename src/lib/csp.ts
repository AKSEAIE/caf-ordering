// Tells the browser which scripts may run and where data may go. If somebody
// ever got a script into a page, it wouldn't have this request's nonce, so it
// wouldn't run.
export function contentSecurityPolicy(nonce: string, supabaseUrl: string, isDev: boolean): string {
  const api = new URL(supabaseUrl).origin;
  const live = api.replace(/^http/, "ws");
  return [
    "default-src 'self'",
    // React needs eval in development only.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // The map positions itself with inline styles.
    "style-src 'self' 'unsafe-inline'",
    // Dish photos can be on any site; map tiles come from OpenStreetMap.
    "img-src 'self' data: blob: https:",
    `connect-src 'self' ${api} ${live}${isDev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    // No other site may show these pages in a frame and trick staff into taps.
    "frame-ancestors 'none'",
  ].join("; ");
}
