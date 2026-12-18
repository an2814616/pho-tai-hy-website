/**
 * Đo lượt truy cập bằng Umami Cloud (không cookie, không lưu IP). Chỉ bật khi đặt `NEXT_PUBLIC_UMAMI_WEBSITE_ID`
 * lúc build – đặt trên **production**, không đặt ở máy dev / bản thử kín để số liệu không lẫn.
 * Trang Chính sách quyền riêng tư tự đổi nội dung theo cờ này.
 */
export const UMAMI_WEBSITE_ID = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID?.trim() || null;
export const ANALYTICS_ENABLED = UMAMI_WEBSITE_ID !== null;
export const UMAMI_SCRIPT_URL = "https://cloud.umami.is/script.js";

/** Tên sự kiện (tiếng Việt không dấu cho dễ đọc trên bảng Umami). */
export type AnalyticsEvent =
  | "goi"
  | "zalo"
  | "chi-duong"
  | "them-vao-gio"
  | "dat-hang"
  // Trò chơi Giải phẫu tô phở (trang chủ): bấm nút tròn mở trò chơi · mở một phần · khám phá đủ và chan nước dùng
  | "mo-to-pho"
  | "kham-pha-to-pho"
  | "chan-nuoc-dung"
  // Nút "Đánh giá quán trên Google" (phần Ghé quán trang chủ)
  | "danh-gia-google";

type UmamiData = Record<string, string | number>;
declare global {
  interface Window {
    umami?: { track: (event: string, data?: UmamiData) => void };
  }
}

/** Ghi một sự kiện; chưa bật đo lường / script bị chặn → bỏ qua, không bao giờ làm hỏng thao tác của khách. */
export function track(event: AnalyticsEvent, data?: UmamiData): void {
  if (!ANALYTICS_ENABLED || typeof window === "undefined") return;
  try {
    window.umami?.track(event, data);
  } catch {
    // Không làm gì: đo lường không được ảnh hưởng tới website.
  }
}
