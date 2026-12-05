import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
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
