import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";

const isDev = process.env.NODE_ENV === "development";

const withSerwist = withSerwistInit({
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
  cacheOnNavigation: true,
  reloadOnOnline: true,
  disable: isDev,
});

// CSP moved to middleware.ts so each request can inject a fresh nonce
// for inline scripts. Static security headers (X-Frame-Options, HSTS,
// etc.) stay here because they don't need per-request data.

const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: __dirname,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
      // Dev only: local Supabase storage serves coach logos over http from
      // 127.0.0.1 / LAN IP on port 54321.
      ...(process.env.NODE_ENV === "development"
        ? [{ protocol: "http" as const, hostname: "**", port: "54321" }]
        : []),
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options",            value: "DENY" },
          { key: "X-Content-Type-Options",     value: "nosniff" },
          { key: "Referrer-Policy",            value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy",         value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security",  value: "max-age=63072000; includeSubDomains; preload" },
          // Cross-Origin isolation: blocks Spectre-class side channels by
          // refusing window references to / from cross-origin contexts.
          // Not COEP require-corp because that breaks Supabase storage
          // images served from a different subdomain without a CORP
          // header. same-origin-allow-popups keeps OAuth popup flows
          // (Supabase magic links opening in popup) intact.
          { key: "Cross-Origin-Opener-Policy",  value: "same-origin-allow-popups" },
          { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
        ],
      },
    ];
  },
};

export default withSerwist(nextConfig);
