/**
 * Địa chỉ gốc của website (không có "/" cuối), dùng cho link tuyệt đối: sitemap, robots, JSON-LD,
 * ảnh chia sẻ (metadataBase). Đặt `NEXT_PUBLIC_APP_URL` = tên miền thật khi triển khai.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");

/**
 * `SITE_ENV=staging` → bản thử kín: robots chặn hết, sitemap rỗng, header `X-Robots-Tag: noindex`
 * (next.config.ts). Phải đặt cả lúc build vì robots.txt và header được sinh lúc build.
 */
export const IS_STAGING = process.env.SITE_ENV === "staging";

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
