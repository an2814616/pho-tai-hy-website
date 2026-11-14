import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";

/** Nội dung website cho trang cấu hình (chỉ ADMIN). */
export async function getAdminSiteSetting() {
  await requireRole("ADMIN");
  return db.siteSetting.findUnique({ where: { id: "site" } });
}

/** Công tắc đặt hàng online cho trang cấu hình (chỉ ADMIN). Chưa có dòng SiteSetting → null. */
export async function getAdminOrderingSetting() {
  await requireRole("ADMIN");
  return db.siteSetting.findUnique({
    where: { id: "site" },
    select: {
      orderingEnabled: true,
      deliveryEnabled: true,
      deliveryNoteVi: true,
      deliveryNoteEn: true,
      deliveryFeePerKm: true,
      deliveryMaxMeters: true,
      deliveryMinFee: true,
      freeDeliveryFrom: true,
      surchargeAmount: true,
      surchargeLabelVi: true,
      surchargeLabelEn: true,
      autoCancelMinutes: true,
    },
  });
}
