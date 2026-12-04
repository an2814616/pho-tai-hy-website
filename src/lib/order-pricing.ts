/**
 * Tính tiền đơn hàng (ADR 0003) – dùng CHUNG cho trình duyệt (hiện cho khách trước khi đặt) và máy chủ
 * (tính lại khi tạo đơn). Mọi số tiền là Int VNĐ.
 *
 * Phí giao = quãng đường xe máy × đơn giá/km:
 * - km làm tròn LÊN 0,1 km (3.210 m → 3,3 km);
 * - phí làm tròn LÊN 1.000đ; không thấp hơn phí tối thiểu (nếu có);
 * - tiền món ≥ mức miễn phí (nếu có) → 0đ.
 * Phụ phí (mưa / cao điểm) chỉ áp cho đơn giao, hiện thành dòng riêng.
 */

export type Fulfillment = "PICKUP" | "DELIVERY";

export type DeliveryPricing = {
  feePerKm: number;
  maxMeters: number;
  minFee: number | null;
  freeFrom: number | null;
  /** null = phụ phí đang tắt */
  surcharge: { amount: number; labelVi: string; labelEn: string | null } | null;
};

export type OrderTotals = {
  subtotal: number;
  deliveryFee: number;
  surcharge: number;
  total: number;
};

/** Số km tính tiền: làm tròn lên 0,1 km. Trả về số phần mười km (32 = 3,2 km) để không lệch số thực. */
export function billableTenthsKm(meters: number): number {
  return Math.max(0, Math.ceil(meters / 100));
}

/** "3,2 km" / "3.2 km" */
export function formatKm(meters: number, lang: "vi" | "en"): string {
  const km = billableTenthsKm(meters) / 10;
  return `${km.toLocaleString(lang === "en" ? "en-US" : "vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`;
}

export function deliveryFeeFor(meters: number, subtotal: number, pricing: DeliveryPricing): number {
  if (pricing.freeFrom !== null && subtotal >= pricing.freeFrom) return 0;
  const raw = (billableTenthsKm(meters) * pricing.feePerKm) / 10;
  const fee = Math.ceil(raw / 1000) * 1000;
  return Math.max(fee, pricing.minFee ?? 0);
}

export function isWithinRange(meters: number, pricing: DeliveryPricing): boolean {
  return meters <= pricing.maxMeters;
}

/** Tổng tiền đơn. Đơn giao cần `meters` (quãng đường đã báo giá). */
export function orderTotals(
  subtotal: number,
  fulfillment: Fulfillment,
  meters: number | null,
  pricing: DeliveryPricing,
): OrderTotals {
  if (fulfillment === "PICKUP" || meters === null) {
    return { subtotal, deliveryFee: 0, surcharge: 0, total: subtotal };
  }
  const deliveryFee = deliveryFeeFor(meters, subtotal, pricing);
  const surcharge = pricing.surcharge?.amount ?? 0;
  return { subtotal, deliveryFee, surcharge, total: subtotal + deliveryFee + surcharge };
}

/** Còn thiếu bao nhiêu tiền món để được miễn phí giao (null = không có chương trình / đã đủ). */
export function amountToFreeDelivery(subtotal: number, pricing: DeliveryPricing): number | null {
  if (pricing.freeFrom === null || subtotal >= pricing.freeFrom) return null;
  return pricing.freeFrom - subtotal;
}
