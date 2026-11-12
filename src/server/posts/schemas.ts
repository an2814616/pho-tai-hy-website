import { z } from "zod";
import { addDays, parseShopDateTime } from "@/lib/hours";
import { slugify } from "@/lib/slug";
import { slugField, text } from "@/server/menu/schemas";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Tối đa ${max} ký tự`)
    .transform((value) => value || null);

const optionalDate = z
  .string()
  .trim()
  .refine((value) => value === "" || (/^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value, 0) === value), "Ngày không hợp lệ")
  .transform((value) => value || null);

export const POST_TYPE_LABEL = { NEWS: "Tin tức", PROMOTION: "Khuyến mãi" } as const;

/**
 * Bài viết / khuyến mãi. `action`: "draft" = lưu nháp, "publish" = đăng (ngày giờ đăng trống → ngay bây giờ;
 * ở tương lai → hẹn giờ). Ngày khuyến mãi là ngày theo giờ Việt Nam.
 */
export const postSchema = z
  .object({
    type: z.enum(["NEWS", "PROMOTION"], "Chọn loại bài"),
    titleVi: z.string().trim().min(1, "Nhập tiêu đề").max(150, "Tối đa 150 ký tự"),
    titleEn: optionalText(150),
    slug: slugField,
    excerptVi: z.string().trim().min(1, "Nhập đoạn tóm tắt").max(300, "Tối đa 300 ký tự"),
    excerptEn: optionalText(300),
    bodyVi: z.string().trim().min(1, "Nhập nội dung").max(20_000, "Tối đa 20.000 ký tự"),
    bodyEn: optionalText(20_000),
    coverImageId: z
      .string()
      .trim()
      .max(64)
      .transform((value) => value || null),
    action: z.enum(["draft", "publish"]),
    publishedAt: z.string().trim(),
    promoStartsOn: optionalDate,
    promoEndsOn: optionalDate,
  })
  .transform((raw, ctx) => {
    let publishedAt: Date | null = null;
    if (raw.publishedAt) {
      publishedAt = parseShopDateTime(raw.publishedAt);
      if (!publishedAt) {
        ctx.addIssue({ code: "custom", path: ["publishedAt"], message: "Ngày giờ đăng không hợp lệ" });
        return z.NEVER;
      }
    }
    const isPromo = raw.type === "PROMOTION";
    if (isPromo && !raw.promoEndsOn) {
      ctx.addIssue({ code: "custom", path: ["promoEndsOn"], message: "Khuyến mãi cần ngày kết thúc" });
      return z.NEVER;
    }
    if (isPromo && raw.promoStartsOn && raw.promoEndsOn && raw.promoStartsOn > raw.promoEndsOn) {
      ctx.addIssue({ code: "custom", path: ["promoEndsOn"], message: "Ngày kết thúc phải sau ngày bắt đầu" });
      return z.NEVER;
    }
    return {
      type: raw.type,
      titleVi: raw.titleVi,
      titleEn: raw.titleEn,
      slug: raw.slug,
      excerptVi: raw.excerptVi,
      excerptEn: raw.excerptEn,
      bodyVi: raw.bodyVi,
      bodyEn: raw.bodyEn,
      coverImageId: raw.coverImageId,
      publish: raw.action === "publish",
      publishedAt,
      promoStartsOn: isPromo ? raw.promoStartsOn : null,
      promoEndsOn: isPromo ? raw.promoEndsOn : null,
    };
  });

export type PostInput = z.infer<typeof postSchema>;

export function readPostForm(formData: FormData) {
  const raw = {
    type: text(formData, "type"),
    titleVi: text(formData, "titleVi"),
    titleEn: text(formData, "titleEn"),
    slug: text(formData, "slug"),
    excerptVi: text(formData, "excerptVi"),
    excerptEn: text(formData, "excerptEn"),
    bodyVi: text(formData, "bodyVi"),
    bodyEn: text(formData, "bodyEn"),
    coverImageId: text(formData, "coverImageId"),
    action: text(formData, "action") === "publish" ? "publish" : "draft",
    publishedAt: text(formData, "publishedAt"),
    promoStartsOn: text(formData, "promoStartsOn"),
    promoEndsOn: text(formData, "promoEndsOn"),
  };
  // Ô đường dẫn trống → tạo từ tiêu đề tiếng Việt.
  return raw.slug.trim() ? raw : { ...raw, slug: slugify(raw.titleVi) };
}

export type PostDisplayStatus = "DRAFT" | "SCHEDULED" | "PUBLISHED" | "ENDED";

/** Trạng thái hiển thị trong CMS: Nháp / Hẹn giờ / Đã đăng / Khuyến mãi đã kết thúc. */
export function displayStatus(
  post: { status: "DRAFT" | "PUBLISHED"; publishedAt: Date | null; type: "NEWS" | "PROMOTION"; promoEndsOn: Date | null },
  now: Date,
  today: string,
): PostDisplayStatus {
  if (post.status === "DRAFT") return "DRAFT";
  if (post.publishedAt && post.publishedAt > now) return "SCHEDULED";
  if (post.type === "PROMOTION" && post.promoEndsOn && post.promoEndsOn.toISOString().slice(0, 10) < today) return "ENDED";
  return "PUBLISHED";
}

export const DISPLAY_STATUS_LABEL: Record<PostDisplayStatus, string> = {
  DRAFT: "Nháp",
  SCHEDULED: "Hẹn giờ",
  PUBLISHED: "Đã đăng",
  ENDED: "KM đã kết thúc",
};
