import { z } from "zod";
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
  seoDescriptionVi: optionalText(160),
  seoDescriptionEn: optionalText(160),
});

export type SiteSettingInput = z.infer<typeof siteSettingSchema>;

export const SITE_SETTING_KEYS = Object.keys(siteSettingSchema.shape) as (keyof SiteSettingInput)[];

export function readSiteSettingForm(formData: FormData): Record<string, string> {
  return Object.fromEntries(SITE_SETTING_KEYS.map((key) => [key, text(formData, key)]));
}

/* ───────────── Đặt hàng online (ADR 0002) ───────────── */

export const orderingSettingSchema = z.object({
  orderingEnabled: z.boolean(),
  deliveryEnabled: z.boolean(),
  deliveryNoteVi: optionalText(500),
  deliveryNoteEn: optionalText(500),
});

export type OrderingSettingInput = z.infer<typeof orderingSettingSchema>;

export function readOrderingSettingForm(formData: FormData) {
  return {
    orderingEnabled: formData.get("orderingEnabled") === "on",
    deliveryEnabled: formData.get("deliveryEnabled") === "on",
    deliveryNoteVi: text(formData, "deliveryNoteVi"),
    deliveryNoteEn: text(formData, "deliveryNoteEn"),
  };
}
