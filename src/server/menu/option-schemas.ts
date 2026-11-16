import { z } from "zod";
import { text, checked } from "@/server/menu/schemas";

/** Số lựa chọn tối đa trong một nhóm (chống nhập nhầm danh sách quá dài). */
export const MAX_OPTIONS_PER_GROUP = 30;
/** Giá cộng thêm tối đa cho một tuỳ chọn. */
export const MAX_OPTION_PRICE = 1_000_000;

const nameVi = z.string().trim().min(1, "Nhập tên tiếng Việt").max(60, "Tối đa 60 ký tự");
const nameEn = z
  .string()
  .trim()
  .max(60, "Tối đa 60 ký tự")
  .transform((value) => value || null);

/** Giá tuỳ chọn: "0", "5000", "5.000", "5,000đ" → số nguyên VNĐ, 0 = miễn phí (sở thích phục vụ). */
const optionPrice = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s.,đ₫]|vnd/gi, "") || "0")
  .pipe(
    z
      .string()
      .regex(/^\d{1,7}$/, "Giá là số, vd. 5000 (để 0 nếu miễn phí)")
      .transform(Number)
      .pipe(z.number().int().min(0).max(MAX_OPTION_PRICE, "Giá tối đa 1.000.000đ")),
  );

const optionRow = z.object({
  /** Có id = sửa lựa chọn cũ (giữ id để giỏ hàng của khách không bị lệch); trống = thêm mới */
  id: z.string().max(40).default(""),
  nameVi,
  nameEn,
  price: optionPrice,
  isAvailable: z.boolean(),
});

export const optionGroupSchema = z.object({
  nameVi,
  nameEn,
  /** "" = không giới hạn; số 1–30 */
  maxSelect: z
    .string()
    .trim()
    .transform((value) => (value === "" ? null : value))
    .pipe(
      z
        .string()
        .regex(/^\d{1,2}$/, "Nhập số từ 1 đến 30, hoặc để trống")
        .transform(Number)
        .pipe(z.number().int().min(1, "Tối thiểu 1").max(MAX_OPTIONS_PER_GROUP, "Tối đa 30"))
        .nullable(),
    ),
  isActive: z.boolean(),
  categoryIds: z.array(z.string().min(1).max(40)).max(100),
  options: z
    .array(optionRow)
    .min(1, "Thêm ít nhất một lựa chọn")
    .max(MAX_OPTIONS_PER_GROUP, `Tối đa ${MAX_OPTIONS_PER_GROUP} lựa chọn`),
});

export type OptionGroupInput = z.infer<typeof optionGroupSchema>;

/** Dòng lựa chọn dạng thô trong form (giữ nguyên chữ khách nhập để trả lại khi lỗi). */
export type OptionRowRaw = { id: string; nameVi: string; nameEn: string; price: string; isAvailable: boolean };

/** Đọc form nhóm tuỳ chọn; danh sách lựa chọn gửi dạng JSON trong ô ẩn `options`. */
export function readOptionGroupForm(formData: FormData) {
  let rows: unknown = [];
  try {
    rows = JSON.parse(text(formData, "options") || "[]");
  } catch {
    rows = [];
  }
  const options: OptionRowRaw[] = Array.isArray(rows)
    ? rows.slice(0, MAX_OPTIONS_PER_GROUP + 1).map((row) => {
        const r = (typeof row === "object" && row !== null ? row : {}) as Record<string, unknown>;
        return {
          id: typeof r.id === "string" ? r.id : "",
          nameVi: typeof r.nameVi === "string" ? r.nameVi : "",
          nameEn: typeof r.nameEn === "string" ? r.nameEn : "",
          price: typeof r.price === "string" ? r.price : String(r.price ?? ""),
          isAvailable: r.isAvailable !== false,
        };
      })
    : [];
  return {
    nameVi: text(formData, "nameVi"),
    nameEn: text(formData, "nameEn"),
    maxSelect: text(formData, "maxSelect"),
    isActive: checked(formData, "isActive"),
    categoryIds: formData.getAll("categoryIds").filter((v): v is string => typeof v === "string"),
    options,
  };
}

/** Lỗi Zod → khoá phẳng: "nameVi", "options" (chung), "options.2.price" (từng dòng). */
export function optionGroupErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0] === "options" && issue.path.length >= 3 ? issue.path.slice(0, 3).join(".") : String(issue.path[0] ?? "form");
    result[key] ??= issue.message;
  }
  return result;
}
