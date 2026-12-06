import { CATEGORY_LAYOUTS } from "@/lib/menu-layout";
import { z } from "zod";
export type { FormState } from "@/lib/form-state";
import { SLUG_MAX_LENGTH, SLUG_PATTERN, slugify } from "@/lib/slug";

export function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export function checked(formData: FormData, key: string): boolean {
  return formData.get(key) === "on";
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Tối đa ${max} ký tự`)
    .transform((value) => value || null);

const nameVi = z.string().trim().min(1, "Nhập tên tiếng Việt").max(100, "Tối đa 100 ký tự");

/** Ô đường dẫn để trống → tự tạo từ tên tiếng Việt. */
export const slugField = z
  .string()
  .trim()
  .toLowerCase()
  .max(SLUG_MAX_LENGTH, `Tối đa ${SLUG_MAX_LENGTH} ký tự`)
  .regex(SLUG_PATTERN, "Chỉ dùng chữ thường không dấu, số và dấu gạch ngang (vd. pho-tai)");

function withAutoSlug<T extends { slug: string; nameVi: string }>(raw: T): T {
  return raw.slug.trim() ? raw : { ...raw, slug: slugify(raw.nameVi) };
}

export const categorySchema = z.object({
  nameVi,
  nameEn: optionalText(100),
  slug: slugField,
  isActive: z.boolean(),
  layout: z.enum(CATEGORY_LAYOUTS, { message: "Chọn kiểu hiển thị" }),
});

export type CategoryInput = z.infer<typeof categorySchema>;

export function readCategoryForm(formData: FormData) {
  return withAutoSlug({
    nameVi: text(formData, "nameVi"),
    nameEn: text(formData, "nameEn"),
    slug: text(formData, "slug"),
    isActive: checked(formData, "isActive"),
    layout: text(formData, "layout") || "AUTO",
  });
}

export const MIN_PRICE = 1_000;
export const MAX_PRICE = 10_000_000;

/** Giá nhập "45000", "45.000", "45,000đ" → 45000 (số nguyên VNĐ). */
const priceField = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s.,đ₫]|vnd/gi, ""))
  .pipe(z.string().regex(/^\d{1,9}$/, "Nhập giá bằng số, vd. 45000"))
  .transform(Number)
  .pipe(
    z
      .number()
      .int()
      .min(MIN_PRICE, `Giá tối thiểu ${MIN_PRICE.toLocaleString("vi-VN")}đ`)
      .max(MAX_PRICE, `Giá tối đa ${MAX_PRICE.toLocaleString("vi-VN")}đ`),
  );

/** Ô "Đến" của khoảng giá: để trống → null (món một giá). */
const optionalPriceField = z
  .string()
  .trim()
  .transform((value) => (value === "" ? null : value))
  .pipe(priceField.nullable());

export const menuItemSchema = z
  .object({
  nameVi,
  nameEn: optionalText(100),
  slug: slugField,
  descriptionVi: z.string().trim().max(2000, "Tối đa 2000 ký tự"),
  descriptionEn: optionalText(2000),
  price: priceField,
  priceMax: optionalPriceField,
  categoryId: z.string().min(1, "Chọn danh mục"),
  imageId: z
    .string()
    .trim()
    .max(64)
    .transform((value) => value || null),
  isActive: z.boolean(),
  isAvailable: z.boolean(),
  isFeatured: z.boolean(),
  })
  .refine((item) => item.priceMax === null || item.priceMax > item.price, {
    path: ["priceMax"],
    message: "Giá \"đến\" phải lớn hơn giá \"từ\" (món một giá thì để trống)",
  });

export type MenuItemInput = z.infer<typeof menuItemSchema>;

export function readMenuItemForm(formData: FormData) {
  return withAutoSlug({
    nameVi: text(formData, "nameVi"),
    nameEn: text(formData, "nameEn"),
    slug: text(formData, "slug"),
    descriptionVi: text(formData, "descriptionVi"),
    descriptionEn: text(formData, "descriptionEn"),
    price: text(formData, "price"),
    priceMax: text(formData, "priceMax"),
    categoryId: text(formData, "categoryId"),
    imageId: text(formData, "imageId"),
    isActive: checked(formData, "isActive"),
    isAvailable: checked(formData, "isAvailable"),
    isFeatured: checked(formData, "isFeatured"),
  });
}

/** Lỗi Zod → { tênÔ: thôngBáoĐầuTiên }. */
export function fieldErrorsOf(error: z.ZodError): Partial<Record<string, string>> {
  const result: Partial<Record<string, string>> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    result[key] ??= issue.message;
  }
  return result;
}

export const idSchema = z.string().min(1).max(64);
export const directionSchema = z.enum(["up", "down"]);
