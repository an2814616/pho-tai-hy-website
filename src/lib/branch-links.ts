import type { PublicBranch } from "@/server/dal/branch";

/** Số điện thoại chỉ còn chữ số (và dấu + đầu), dùng cho `tel:`. */
export function phoneDigits(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

/**
 * Số điện thoại để khách đọc: "0852658865" → "0852 658 865" (di động 10 số, nhóm 4-3-3). Số dạng khác giữ nguyên
 * như nhập trong CMS. Chỉ để hiển thị – link `tel:` / Zalo vẫn dùng `phoneDigits`.
 */
export function formatPhone(phone: string): string {
  const digits = phoneDigits(phone);
  const match = /^(0\d{3})(\d{3})(\d{3})$/.exec(digits);
  return match ? `${match[1]} ${match[2]} ${match[3]}` : phone;
}

/** Link Zalo theo số điện thoại (đổi +84 → 0). */
export function zaloUrl(phone: string): string {
  return `https://zalo.me/${phoneDigits(phone).replace(/^\+84/, "0")}`;
}

/**
 * Link chỉ đường: mở thẳng chế độ dẫn đường của Google Maps (khách không phải bấm thêm "Đường đi").
 * Ưu tiên toạ độ quán; chưa có toạ độ → link Google Maps đã lưu; không có nữa → dẫn đường theo tên + địa chỉ.
 */
export function directionsUrl(
  branch: Pick<PublicBranch, "name" | "address" | "googleMapsUrl" | "latitude" | "longitude">,
): string {
  if (branch.latitude != null && branch.longitude != null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${branch.latitude},${branch.longitude}`;
  }
  if (branch.googleMapsUrl) return branch.googleMapsUrl;
  const query = encodeURIComponent(`${branch.name}, ${branch.address}`);
  return `https://www.google.com/maps/dir/?api=1&destination=${query}`;
}
