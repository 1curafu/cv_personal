import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy", value: "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; font-src 'self' data:" },
        ],
      },
      {
        source: "/api/:route(ask|tailor|contact)",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
    ]
  },
  // Pin the workspace root so Next.js doesn't mis-infer it from stray
  // lockfiles further up the tree (e.g. ~/package-lock.json).
  turbopack: {
    root: path.join(__dirname),
  },
  experimental: {
    // The root layout lives in app/[lang], so unmatched URLs need their own 404 page.
    globalNotFound: true,
  },
};

export default nextConfig;
