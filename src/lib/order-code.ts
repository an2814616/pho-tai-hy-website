/** Mã đơn trong URL: "TH-" + 6 ký tự (bỏ 0/O/1/I/L dễ nhầm). Dùng chung server (đọc đơn) và client (tra cứu đơn). */
export const ORDER_CODE_PATTERN = /^TH-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;

/**
 * Chuẩn hoá mã khách gõ: bỏ khoảng trắng, viết hoa, tự thêm "TH-" nếu thiếu (vd. "th abc234" → "TH-ABC234").
 * Trả về mã hợp lệ hoặc `null`.
 */
export function normalizeOrderCode(input: string): string | null {
  const compact = input.replace(/\s+/g, "").toUpperCase();
  // Thử "đã có tiền tố" trước, rồi "chưa có" (phần đuôi cũng có thể bắt đầu bằng "TH", vd. TH-THK234).
  const candidates = [compact.replace(/^TH-?/, "TH-"), `TH-${compact}`];
  return candidates.find((code) => ORDER_CODE_PATTERN.test(code)) ?? null;
}
