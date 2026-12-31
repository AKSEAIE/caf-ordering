import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Stop a deployment that is missing a setting, instead of putting a broken
// site online. The names are explained in docs/DEPLOY.md.
if (process.env.VERCEL) {
  const missing = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_SECRET_KEY",
    "ADMIN_EMAIL",
  ].filter((name) => !process.env[name]?.trim());
  if (missing.length > 0) throw new Error(`Missing environment variables: ${missing.join(", ")}`);
}

// cacheComponents is off: every page here depends on per-request data
// (language cookie, live orders), so there is nothing to prerender.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Pages get a full Content-Security-Policy from src/proxy.ts.
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          // Only our own pages may ask: the QR scanner and "Use my location".
          { key: "Permissions-Policy", value: "camera=(self), geolocation=(self), microphone=(), payment=(), usb=()" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Keeps order links private. The map tiles need the site's origin, so not "no-referrer".
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      {
        source: "/:slug/order/:token",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);
