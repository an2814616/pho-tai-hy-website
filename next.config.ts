import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // App có nhiều root layout ((vi), (en), (admin)) → cần 404 chung: src/app/global-not-found.tsx
    globalNotFound: true,
    // Tải ảnh ≤ 10MB qua Server Action (+ phần đầu multipart). Kiểm tra 10MB thật ở src/server/media.
    serverActions: { bodySizeLimit: "11mb" },
    // proxy.ts chạy trên /admin/* và đệm body; vượt giới hạn sẽ bị cắt → phải ≥ giới hạn trên.
    proxyClientMaxBodySize: "11mb",
  },
};

export default nextConfig;
