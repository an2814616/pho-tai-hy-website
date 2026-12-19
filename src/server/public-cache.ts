import { cacheLife, cacheTag, updateTag } from "next/cache";

/**
 * Cache nội dung trang công khai (cấu hình quán, đặt hàng, chi nhánh, thực đơn) – bước 28.
 *
 * Các hàm DAL công khai mở đầu bằng `"use cache"` rồi gọi `cachePublicContent()`: kết quả nằm sẵn trong khung tĩnh
 * của trang (hiện cùng lúc với khung, không phải chờ React "lật" khối Suspense), DB không bị hỏi mỗi lượt xem.
 * Hệ quả: `npm run build` cần DB đang chạy (dữ liệu được đọc lúc build).
 *
 * Mọi Server Action CMS ghi vào dữ liệu trên phải gọi `refreshPublicContent()` SAU khi transaction xong (không gọi
 * bên trong transaction: một lượt xem chen vào trước khi commit sẽ cache lại dữ liệu cũ).
 * Sửa thẳng DB (script, Prisma Studio) → trang tự cập nhật sau tối đa ~1 giờ (cacheLife "hours").
 *
 * Bài viết (hẹn giờ đăng, khuyến mãi hết hạn) dùng `cacheTimedContent()`: cùng nhãn nhưng tự đọc lại sau ~1 phút.
 * KHÔNG cache đơn hàng.
 * Trạng thái "Đang mở / Đã đóng" tính từ giờ thật trong component (gọi `connection()` trước).
 */
export const PUBLIC_CONTENT_TAG = "public-content";

/** Gọi ngay sau `"use cache"` trong hàm DAL công khai. */
export function cachePublicContent(): void {
  cacheTag(PUBLIC_CONTENT_TAG);
  cacheLife("hours");
}

/**
 * Như `cachePublicContent()` cho dữ liệu phụ thuộc ngày giờ (bài hẹn giờ, khuyến mãi): quá 1 phút thì lượt xem kế tiếp
 * kích hoạt đọc lại, quá 1 giờ thì chờ bản mới. Nhờ vậy nội dung nằm sẵn trong HTML cho Google và bot AI.
 */
export function cacheTimedContent(): void {
  cacheTag(PUBLIC_CONTENT_TAG);
  cacheLife("minutes");
}

/** Gọi trong Server Action, sau khi ghi xong dữ liệu công khai: lượt xem kế tiếp đọc lại DB. */
export function refreshPublicContent(): void {
  updateTag(PUBLIC_CONTENT_TAG);
}
