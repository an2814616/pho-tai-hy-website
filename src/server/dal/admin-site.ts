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

/** Ảnh khuôn viên thêm của chuỗi ảnh trang chủ + chú thích, theo thứ tự hiển thị (chỉ ADMIN). */
export async function getAdminHeroSlides() {
  await requireRole("ADMIN");
  return db.heroSlide.findMany({
    orderBy: { displayOrder: "asc" },
    select: { imageId: true, captionVi: true, captionEn: true },
  });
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

/** "Giải phẫu tô phở" cho trang CMS Trang chủ (chỉ ADMIN). */
export async function getAdminBowl() {
  await requireRole("ADMIN");
  const [site, parts] = await Promise.all([
    db.siteSetting.findUnique({
      where: { id: "site" },
      select: { bowlImageId: true, bowlTitleVi: true, bowlTitleEn: true, bowlIntroVi: true, bowlIntroEn: true, bowlItemId: true },
    }),
    db.bowlPart.findMany({
      orderBy: { displayOrder: "asc" },
      select: { x: true, y: true, nameVi: true, nameEn: true, factVi: true, factEn: true, menuItemId: true },
    }),
  ]);
  return { site, parts };
}

/** "Đằng sau mỗi tô phở" cho trang CMS Trang chủ (chỉ ADMIN). */
export async function getAdminBehind() {
  await requireRole("ADMIN");
  const [site, moments] = await Promise.all([
    db.siteSetting.findUnique({ where: { id: "site" }, select: { behindTitleVi: true, behindTitleEn: true } }),
    db.behindMoment.findMany({
      orderBy: { displayOrder: "asc" },
      select: { timeVi: true, timeEn: true, titleVi: true, titleEn: true, textVi: true, textEn: true, imageId: true },
    }),
  ]);
  return { site, moments };
}

/** Món để chọn trong trò chơi Giải phẫu tô phở (mọi món, món ẩn có ghi chú). */
export async function getMenuItemChoices() {
  await requireRole("ADMIN");
  return db.menuItem.findMany({
    orderBy: [{ category: { displayOrder: "asc" } }, { displayOrder: "asc" }],
    select: { id: true, nameVi: true, price: true, priceMax: true, isActive: true, category: { select: { nameVi: true } } },
  });
}

/** Một món theo slug (id + ảnh) – dựng bản gợi ý trong CMS Trang chủ (chỉ ADMIN). */
export async function getMenuItemBySlug(slug: string) {
  await requireRole("ADMIN");
  return db.menuItem.findUnique({ where: { slug }, select: { id: true, imageId: true } });
}
