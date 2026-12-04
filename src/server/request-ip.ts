import { headers } from "next/headers";

/**
 * IP khách – chỉ dùng cho giới hạn tần suất (đặt đơn, tra bản đồ), không lưu.
 *
 * Lấy giá trị **cuối** của `x-forwarded-for`: đó là IP do reverse proxy của mình (Caddy/Nginx) ghi vào.
 * Các giá trị phía trước khách tự gửi được → lấy giá trị đầu thì khách đổi IP giả để vượt giới hạn.
 * Caddy ghi đè header (1 giá trị), Nginx `$proxy_add_x_forwarded_for` nối thêm vào cuối – cả hai đều đúng.
 * G5: web phải chỉ nhận kết nối qua proxy (Next không mở cổng ra Internet), nếu không header vẫn giả được.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return forwarded || h.get("x-real-ip")?.trim() || "unknown";
}
