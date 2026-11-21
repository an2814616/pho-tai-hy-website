/** "0901 234 567", "+84 90-123-4567" → "0901234567"; số di động / cố định VN 10–11 số. */
export function normalizePhone(value: string): string {
  return value.replace(/[\s.\-()]/g, "").replace(/^\+?84/, "0");
}

/** Số điện thoại Việt Nam hợp lệ sau khi chuẩn hoá – dùng chung cho form (kiểm tra khi rời ô) và máy chủ (Zod). */
export const VN_PHONE_PATTERN = /^0\d{9,10}$/;

export function isValidVnPhone(value: string): boolean {
  return VN_PHONE_PATTERN.test(normalizePhone(value));
}
