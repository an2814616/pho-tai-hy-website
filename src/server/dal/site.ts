import type { MediaImage } from "@/lib/media";
import type { PageBannerPage } from "@/lib/page-banners";
import type { DeliveryPricing } from "@/lib/order-pricing";
import { db } from "@/server/db";
import { deliveryReady, pricingSelect, readShopOrigin, toDeliveryPricing } from "@/server/orders/pricing";
import { cachePublicContent } from "@/server/public-cache";

const imageSelect = {
  select: { storageKey: true, widths: true, width: true, height: true, altVi: true, altEn: true },
} as const;

export type PublicSiteSetting = {
  heroTitleVi: string;
  heroTitleEn: string | null;
  heroTextVi: string;
  heroTextEn: string | null;
  heroImage: MediaImage | null;
  storyTitleVi: string;
  storyTitleEn: string | null;
  storyVi: string;
  storyEn: string | null;
  storyImage: MediaImage | null;
  establishedYear: number | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  googleReviewUrl: string | null;
  seoDescriptionVi: string | null;
  seoDescriptionEn: string | null;
};

/**
 * Nội dung chung của website. Có cache (src/server/public-cache.ts) → nằm sẵn trong khung tĩnh của trang.
 * Chưa có dòng nào (chưa seed) → null, trang tự dùng nội dung mặc định.
 */
export async function getSiteSetting(): Promise<PublicSiteSetting | null> {
  "use cache";
  cachePublicContent();
  return db.siteSetting.findUnique({
    where: { id: "site" },
    select: {
      heroTitleVi: true,
      heroTitleEn: true,
      heroTextVi: true,
      heroTextEn: true,
      heroImage: imageSelect,
      storyTitleVi: true,
      storyTitleEn: true,
      storyVi: true,
      storyEn: true,
      storyImage: imageSelect,
      establishedYear: true,
      facebookUrl: true,
      instagramUrl: true,
      tiktokUrl: true,
      googleReviewUrl: true,
      seoDescriptionVi: true,
      seoDescriptionEn: true,
    },
  });
}

/** Ảnh trong chuỗi trang chủ + chú thích hiện trên ảnh (chỉ ảnh khuôn viên thêm mới có; ảnh chính = null). */
export type HeroImage = MediaImage & { captionVi: string | null; captionEn: string | null };

/**
 * Ảnh chuỗi trang chủ: ảnh chính (SiteSetting.heroImage) trước, rồi ảnh khuôn viên thêm theo thứ tự CMS.
 * Bỏ ảnh trùng. Có cache như getSiteSetting (Server Action CMS gọi refreshPublicContent()).
 */
export async function getHeroImages(): Promise<HeroImage[]> {
  "use cache";
  cachePublicContent();
  const [site, slides] = await Promise.all([
    db.siteSetting.findUnique({ where: { id: "site" }, select: { heroImage: imageSelect } }),
    db.heroSlide.findMany({
      orderBy: { displayOrder: "asc" },
      select: { image: imageSelect, captionVi: true, captionEn: true },
    }),
  ]);
  const images: HeroImage[] = [
    ...(site?.heroImage ? [{ ...site.heroImage, captionVi: null, captionEn: null }] : []),
    ...slides.map(({ image, captionVi, captionEn }) => ({ ...image, captionVi, captionEn })),
  ];
  return images.filter((image, i) => images.findIndex((other) => other.storageKey === image.storageKey) === i);
}

/** Ảnh phần "Không gian quán" trên trang chủ (chọn + xếp thứ tự trong CMS). Chưa chọn ảnh nào → mảng rỗng, phần này ẩn. */
export async function getSpacePhotos(): Promise<HeroImage[]> {
  "use cache";
  cachePublicContent();
  const slides = await db.heroSlide.findMany({
    orderBy: { displayOrder: "asc" },
    select: { image: imageSelect, captionVi: true, captionEn: true },
  });
  return slides.map(({ image, captionVi, captionEn }) => ({ ...image, captionVi, captionEn }));
}

/**
 * Ảnh đầu trang (Thực đơn, Giới thiệu, Liên hệ, Tin tức): ảnh chọn riêng trong CMS (bảng page_banners),
 * chưa chọn → ảnh đầu tiên của chuỗi ảnh trang chủ; không có ảnh nào → null. Có cache như getSiteSetting.
 */
export async function getPageBannerImage(page: PageBannerPage): Promise<MediaImage | null> {
  "use cache";
  cachePublicContent();
  const banner = await db.pageBanner.findUnique({ where: { page }, select: { image: imageSelect } });
  if (banner) return banner.image;
  const [first] = await getHeroImages();
  return first ?? null;
}

export type OrderingSettings = {
  orderingEnabled: boolean;
  /** Giao hàng dùng được: công tắc bật + quán có toạ độ + có khoá Goong (ADR 0003) */
  deliveryEnabled: boolean;
  deliveryNoteVi: string | null;
  deliveryNoteEn: string | null;
  /** Bảng giá phí giao / phụ phí hiện tại – trình duyệt dùng để hiện tổng trước khi đặt */
  pricing: DeliveryPricing;
  /** Toạ độ quán (công khai) – tâm bản đồ khi khách chọn điểm giao */
  shopLocation: { lat: number; lng: number } | null;
};

const ORDERING_OFF: OrderingSettings = {
  orderingEnabled: false,
  deliveryEnabled: false,
  deliveryNoteVi: null,
  deliveryNoteEn: null,
  pricing: { feePerKm: 0, maxMeters: 0, minFee: null, freeFrom: null, surcharge: null },
  shopLocation: null,
};

/**
 * Công tắc đặt hàng online (ADR 0002). Có cache như getSiteSetting – có khoá Goong mới thì build lại.
 * Chưa có dòng SiteSetting → coi như tắt. Giao hàng chỉ bật khi nhận đơn cũng bật.
 */
export async function getOrderingSettings(): Promise<OrderingSettings> {
  "use cache";
  cachePublicContent();
  const row = await db.siteSetting.findUnique({
    where: { id: "site" },
    select: { orderingEnabled: true, deliveryEnabled: true, deliveryNoteVi: true, deliveryNoteEn: true, ...pricingSelect },
  });
  if (!row?.orderingEnabled) return ORDERING_OFF;
  const origin = await readShopOrigin();
  return {
    orderingEnabled: true,
    deliveryEnabled: deliveryReady(row.deliveryEnabled, origin),
    shopLocation: origin,
    deliveryNoteVi: row.deliveryNoteVi,
    deliveryNoteEn: row.deliveryNoteEn,
    pricing: toDeliveryPricing(row),
  };
}

/** Tách văn bản thuần thành các đoạn (cách nhau bằng dòng trống). */
export function paragraphs(text: string): string[] {
  return text
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
