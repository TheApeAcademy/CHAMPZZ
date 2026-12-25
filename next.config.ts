import type { NextConfig } from "next";

// cacheComponents is deliberately off. Almost every Champzz page reads the
// signed-in user and tenant data, and caching rendered output across requests
// is the wrong default for a multi-tenant children's platform: one cache-key
// mistake would show one org's data to another. Pages stay dynamic; the
// database (RLS) is the only source of truth for who sees what.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: { "/bible/search": ["./public/bible/*.json"] },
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
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(self)" },
        ],
      },
      // No other site may show our pages inside its own, except the town model at /look, which has no accounts in it.
      { source: "/((?!look$).*)", headers: [{ key: "X-Frame-Options", value: "DENY" }] },
      { source: "/look", headers: [{ key: "Content-Security-Policy", value: `frame-ancestors 'self' https://zebraish.com https://www.zebraish.com${process.env.NODE_ENV === "production" ? "" : " http://localhost:*"}` }] },
      {
        // The 3D town is a few megabytes, and Bible text never changes: do not fetch it again on every visit.
        source: "/:dir(town|art|bible)/:file(.*\\..*)",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=604800" }],
      },
    ];
  },
};

export default nextConfig;
