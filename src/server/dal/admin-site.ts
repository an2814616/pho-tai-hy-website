import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";

/** Nội dung website cho trang cấu hình (chỉ ADMIN). */
export async function getAdminSiteSetting() {
  await requireRole("ADMIN");
  return db.siteSetting.findUnique({ where: { id: "site" } });
}

/** Ảnh đầu trang đã chọn (bảng page_banners) – chỉ ADMIN. */
export async function getAdminPageBanners() {
  await requireRole("ADMIN");
  return db.pageBanner.findMany({ select: { page: true, imageId: true } });
}

/** Ảnh khuôn viên thêm của chuỗi ảnh trang chủ, theo thứ tự hiển thị (chỉ ADMIN). */
export async function getAdminHeroSlideIds(): Promise<string[]> {
  await requireRole("ADMIN");
  const slides = await db.heroSlide.findMany({ orderBy: { displayOrder: "asc" }, select: { imageId: true } });
  return slides.map((slide) => slide.imageId);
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
