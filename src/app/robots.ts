import type { MetadataRoute } from "next";

// Menus may be found by search engines; the counter and admin pages shouldn't.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/staff", "/admin"] } };
}
