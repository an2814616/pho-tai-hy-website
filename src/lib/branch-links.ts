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

/**
 * Khung nhúng chính thức của Google Maps + link thẳng tới phần đánh giá, dựng từ mã địa điểm (`!1s0x…:0x…`) trong link
 * Google Maps dài mà CMS đang lưu. Link rút gọn / chưa có toạ độ → null.
 */
export function googlePlaceRef(
  branch: Pick<PublicBranch, "name" | "googleMapsUrl" | "latitude" | "longitude">,
  lang: string,
): { embedUrl: string; reviewsUrl: string } | null {
  const id = /!1s(0x[0-9a-f]+):(0x[0-9a-f]+)/i.exec(branch.googleMapsUrl ?? "");
  if (!id || branch.latitude == null || branch.longitude == null) return null;
  const name = encodeURIComponent(branch.name);
  const view = `!1m12!1m3!1d1900!2d${branch.longitude}!3d${branch.latitude}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1`;
  return {
    embedUrl: `https://www.google.com/maps/embed?pb=!1m18${view}!3m3!1m2!1s${id[1]}%3A${id[2]}!2s${name}!5e0!3m2!1s${lang}!2s!4v1`,
    reviewsUrl: `https://www.google.com/maps/place/${name}/data=!4m4!3m3!1s${id[1]}:${id[2]}!9m1!1b1?hl=${lang}`,
  };
}
