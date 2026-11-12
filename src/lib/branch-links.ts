import type { PublicBranch } from "@/server/dal/branch";

/** Số điện thoại chỉ còn chữ số (và dấu + đầu), dùng cho `tel:`. */
export function phoneDigits(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

/** Link Zalo theo số điện thoại (đổi +84 → 0). */
export function zaloUrl(phone: string): string {
  return `https://zalo.me/${phoneDigits(phone).replace(/^\+84/, "0")}`;
}

/** Link chỉ đường: ưu tiên link Google Maps đã lưu, không có thì tìm theo tên + địa chỉ. */
export function directionsUrl(branch: Pick<PublicBranch, "name" | "address" | "googleMapsUrl">): string {
  if (branch.googleMapsUrl) return branch.googleMapsUrl;
  const query = encodeURIComponent(`${branch.name}, ${branch.address}`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}
