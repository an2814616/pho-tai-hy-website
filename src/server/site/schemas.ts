import { z } from "zod";
import { HERO_CAPTION_MAX, MAX_HERO_SLIDES } from "@/lib/media";
import { PAGE_BANNER_PAGES, pageBannerField } from "@/lib/page-banners";
import { idSchema, text } from "@/server/menu/schemas";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Tối đa ${max} ký tự`)
    .transform((value) => value || null);

const required = (label: string, max: number) =>
  z.string().trim().min(1, `Nhập ${label}`).max(max, `Tối đa ${max} ký tự`);

/** Link mạng xã hội: chỉ https và đúng tên miền (tránh dán nhầm / link độc). */
const socialUrl = (hosts: string[], example: string) =>
  z
    .string()
    .trim()
    .max(300, "Tối đa 300 ký tự")
    .refine((value) => {
      if (!value) return true;
      try {
        const url = new URL(value);
        const host = url.hostname.replace(/^www\.|^m\./, "");
        return url.protocol === "https:" && hosts.includes(host);
      } catch {
        return false;
      }
    }, `Dán link https, vd. ${example}`)
    .transform((value) => value || null);

const imageId = z
  .string()
  .trim()
  .transform((value) => value || null)
  .pipe(idSchema.nullable());

const thisYear = new Date().getFullYear();

export const siteSettingSchema = z.object({
  heroTitleVi: required("tiêu đề trang chủ", 120),
  heroTitleEn: optionalText(120),
  heroTextVi: required("đoạn giới thiệu", 400),
  heroTextEn: optionalText(400),
  heroImageId: imageId,
  storyTitleVi: required("tiêu đề câu chuyện", 120),
  storyTitleEn: optionalText(120),
  storyVi: required("câu chuyện", 5000),
  storyEn: optionalText(5000),
  storyImageId: imageId,
  establishedYear: z
    .string()
    .trim()
    .refine((value) => value === "" || /^\d{4}$/.test(value), "Nhập năm 4 chữ số, vd. 1998")
    .transform((value) => (value ? Number(value) : null))
    .refine((value) => value === null || (value >= 1900 && value <= thisYear), `Năm từ 1900 đến ${thisYear}`),
  facebookUrl: socialUrl(["facebook.com", "fb.com"], "https://facebook.com/photaihy"),
  instagramUrl: socialUrl(["instagram.com"], "https://instagram.com/photaihy"),
  tiktokUrl: socialUrl(["tiktok.com"], "https://tiktok.com/@photaihy"),
  googleReviewUrl: socialUrl(
    ["g.page", "search.google.com", "google.com", "maps.app.goo.gl", "goo.gl"],
    "https://g.page/r/…/review",
  ),
  seoDescriptionVi: optionalText(160),
  seoDescriptionEn: optionalText(160),
});

export type SiteSettingInput = z.infer<typeof siteSettingSchema>;

export const SITE_SETTING_KEYS = Object.keys(siteSettingSchema.shape) as (keyof SiteSettingInput)[];

export function readSiteSettingForm(formData: FormData): Record<string, string> {
  return Object.fromEntries(SITE_SETTING_KEYS.map((key) => [key, text(formData, key)]));
}

/* ───────────── Ảnh đầu trang (bảng page_banners) ───────────── */

/** Mỗi trang một ô `bannerMenu`, `bannerAbout`…: id ảnh hoặc "" (= dùng ảnh trang chủ). */
export const pageBannersSchema = z.object(
  Object.fromEntries(PAGE_BANNER_PAGES.map((page) => [pageBannerField(page), imageId])) as Record<
    ReturnType<typeof pageBannerField>,
    typeof imageId
  >,
);
export type PageBannersInput = z.infer<typeof pageBannersSchema>;

export function readPageBannersForm(formData: FormData): Record<string, string> {
  return Object.fromEntries(PAGE_BANNER_PAGES.map((page) => [pageBannerField(page), text(formData, pageBannerField(page))]));
}

/* ───────────── Chuỗi ảnh trang chủ ───────────── */

/** Ô ẩn `heroSlideIds` = "id1,id2,…" theo thứ tự hiển thị (ảnh khuôn viên thêm, sau ảnh chính). */
export const heroSlideIdsSchema = z
  .string()
  .transform((value) => value.split(",").map((id) => id.trim()).filter(Boolean))
  .pipe(
    z
      .array(idSchema)
      .max(MAX_HERO_SLIDES, `Tối đa ${MAX_HERO_SLIDES} ảnh khuôn viên`)
      .refine((ids) => new Set(ids).size === ids.length, "Mỗi ảnh chỉ chọn một lần"),
  );


const captionText = z
  .string()
  .trim()
  .max(HERO_CAPTION_MAX, `Chú thích tối đa ${HERO_CAPTION_MAX} ký tự`)
  .transform((value) => value || null);

/**
 * Ô ẩn `heroSlideCaptions` = JSON `{ "<imageId>": { "vi": "…", "en": "…" } }`. Trống / JSON hỏng → báo lỗi chung;
 * ảnh không có trong chuỗi bị bỏ qua ở Server Action.
 */
export const heroSlideCaptionsSchema = z
  .string()
  .transform((value, ctx) => {
    if (!value.trim()) return {};
    try {
      return JSON.parse(value) as unknown;
    } catch {
      ctx.addIssue({ code: "custom", message: "Chú thích ảnh không hợp lệ, hãy tải lại trang" });
      return z.NEVER;
    }
  })
  .pipe(z.record(idSchema, z.object({ vi: captionText, en: captionText })));

export type HeroSlideCaptions = z.infer<typeof heroSlideCaptionsSchema>;

/* ───────────── Đặt hàng online (ADR 0002) ───────────── */

/** Ô tiền VNĐ: "5.000", "5,000", "5000 đ" → 5000; "" → null; sai → NaN. */
function parseMoney(value: string): number | null {
  const digits = value.replace(/[\s.,đ₫dD]/g, "");
  if (!digits) return null;
  return /^\d{1,9}$/.test(digits) ? Number(digits) : NaN;
}

const rangeMessage = (label: string, min: number, max: number) =>
  `${label} từ ${min.toLocaleString("vi-VN")}đ đến ${max.toLocaleString("vi-VN")}đ`;

const moneyRequired = (label: string, min: number, max: number) =>
  z
    .string()
    .transform(parseMoney)
    .refine((v) => v !== null, `Nhập ${label}`)
    .refine((v) => v === null || (v >= min && v <= max), rangeMessage(label, min, max))
    .transform((v) => v ?? 0);

const moneyOptional = (label: string, min: number, max: number) =>
  z
    .string()
    .transform(parseMoney)
    .refine((v) => v === null || (v >= min && v <= max), rangeMessage(label, min, max));

/** Bán kính giao (km, cho phép "4,5") → mét. */
const radiusKm = z
  .string()
  .trim()
  .transform((value, ctx) => {
    const km = Number(value.replace(",", "."));
    if (!/^\d{1,2}([.,]\d)?$/.test(value) || km < 0.5 || km > 20) {
      ctx.addIssue({ code: "custom", message: "Bán kính từ 0,5 đến 20 km (vd. 5 hoặc 4,5)" });
      return z.NEVER;
    }
    return Math.round(km * 1000);
  });

/** ADR 0002 + 0003. Bật/tắt phụ phí nằm ở trang Đơn hàng (nhân viên trực bấm), ở đây chỉ số tiền + tên. */
export const orderingSettingSchema = z.object({
  orderingEnabled: z.boolean(),
  deliveryEnabled: z.boolean(),
  deliveryNoteVi: optionalText(500),
  deliveryNoteEn: optionalText(500),
  deliveryFeePerKm: moneyRequired("Đơn giá mỗi km", 1_000, 100_000),
  deliveryMaxMeters: radiusKm,
  deliveryMinFee: moneyOptional("Phí tối thiểu", 1_000, 200_000),
  freeDeliveryFrom: moneyOptional("Mức miễn phí giao", 10_000, 10_000_000),
  surchargeAmount: moneyRequired("Phụ phí", 0, 100_000),
  surchargeLabelVi: optionalText(40),
  surchargeLabelEn: optionalText(40),
  autoCancelMinutes: z
    .string()
    .trim()
    .regex(/^\d{1,2}$/, "Nhập số phút từ 0 đến 60 (0 = không tự huỷ)")
    .transform(Number)
    .refine((v) => v <= 60, "Nhập số phút từ 0 đến 60 (0 = không tự huỷ)"),
});

export type OrderingSettingInput = z.infer<typeof orderingSettingSchema>;

export function readOrderingSettingForm(formData: FormData) {
  return {
    orderingEnabled: formData.get("orderingEnabled") === "on",
    deliveryEnabled: formData.get("deliveryEnabled") === "on",
    deliveryNoteVi: text(formData, "deliveryNoteVi"),
    deliveryNoteEn: text(formData, "deliveryNoteEn"),
    deliveryFeePerKm: text(formData, "deliveryFeePerKm"),
    deliveryMaxMeters: text(formData, "deliveryMaxKm"),
    deliveryMinFee: text(formData, "deliveryMinFee"),
    freeDeliveryFrom: text(formData, "freeDeliveryFrom"),
    surchargeAmount: text(formData, "surchargeAmount"),
    surchargeLabelVi: text(formData, "surchargeLabelVi"),
    surchargeLabelEn: text(formData, "surchargeLabelEn"),
    autoCancelMinutes: text(formData, "autoCancelMinutes"),
  };
}