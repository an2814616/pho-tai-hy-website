import type { NextConfig } from "next";

/**
 * Header bảo mật cho mọi trang. Chưa đặt CSP chặn script (Next cần script nội tuyến) – chỉ chặn nhúng trang
 * vào iframe của site khác, plugin, đổi <base> và gửi form ra ngoài.
 * HSTS chỉ bật ở production (HTTPS qua Caddy); localhost là HTTP.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  },
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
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
