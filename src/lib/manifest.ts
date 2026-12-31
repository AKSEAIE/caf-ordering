import type { MetadataRoute } from "next";

// Two installable apps on one site: the customer's and the counter's.
export function manifestResponse(app: Pick<MetadataRoute.Manifest, "id" | "name" | "short_name" | "start_url" | "scope">) {
  const manifest: MetadataRoute.Manifest = {
    ...app,
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#1d1b1a",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return Response.json(manifest, { headers: { "Content-Type": "application/manifest+json" } });
}
