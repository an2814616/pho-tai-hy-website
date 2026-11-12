/**
 * Địa chỉ gốc của website (không có "/" cuối), dùng cho link tuyệt đối: sitemap, robots, JSON-LD,
 * ảnh chia sẻ (metadataBase). Đặt `NEXT_PUBLIC_APP_URL` = tên miền thật khi triển khai.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
