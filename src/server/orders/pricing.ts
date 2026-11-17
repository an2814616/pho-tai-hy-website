import type { DeliveryPricing } from "@/lib/order-pricing";
import { db } from "@/server/db";
import { isMapsConfigured } from "@/server/maps/google";

/** Các cột SiteSetting cần để tính phí giao. */
export const pricingSelect = {
  deliveryFeePerKm: true,
  deliveryMaxMeters: true,
  deliveryMinFee: true,
  freeDeliveryFrom: true,
  surchargeEnabled: true,
  surchargeAmount: true,
  surchargeLabelVi: true,
  surchargeLabelEn: true,
} as const;

type PricingRow = {
  deliveryFeePerKm: number;
  deliveryMaxMeters: number;
  deliveryMinFee: number | null;
  freeDeliveryFrom: number | null;
  surchargeEnabled: boolean;
  surchargeAmount: number;
  surchargeLabelVi: string | null;
  surchargeLabelEn: string | null;
};

export function toDeliveryPricing(row: PricingRow): DeliveryPricing {
  return {
    feePerKm: row.deliveryFeePerKm,
    maxMeters: row.deliveryMaxMeters,
    minFee: row.deliveryMinFee,
    freeFrom: row.freeDeliveryFrom,
    surcharge:
      row.surchargeEnabled && row.surchargeAmount > 0
        ? { amount: row.surchargeAmount, labelVi: row.surchargeLabelVi || "Phụ phí", labelEn: row.surchargeLabelEn }
        : null,
  };
}

export type ShopOrigin = { lat: number; lng: number };

/** Toạ độ quán (chi nhánh đang hoạt động). null = chưa nhập → chưa nhận giao. */
export async function readShopOrigin(): Promise<ShopOrigin | null> {
  const branch = await db.branch.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
    select: { latitude: true, longitude: true },
  });
  if (branch?.latitude == null || branch.longitude == null) return null;
  return { lat: branch.latitude, lng: branch.longitude };
}

/** Giao hàng dùng được: công tắc bật + quán có toạ độ + máy chủ có khoá Google Maps. */
export function deliveryReady(deliveryEnabled: boolean, origin: ShopOrigin | null): boolean {
  return deliveryEnabled && origin !== null && isMapsConfigured();
}
