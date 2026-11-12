import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // App có nhiều root layout ((vi), (en), (admin)) → cần 404 chung: src/app/global-not-found.tsx
    globalNotFound: true,
  },
};

export default nextConfig;
