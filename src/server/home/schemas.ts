import { z } from "zod";
import { idSchema, text } from "@/server/menu/schemas";

/**
 * Trang chủ – "Giải phẫu tô phở" và "Đằng sau mỗi tô phở" (bước 47). Form CMS gửi các ô thường + một ô ẩn JSON
 * (danh sách điểm chạm / khoảnh khắc theo thứ tự hiển thị); mọi thứ được kiểm tra lại ở đây.
 */

export const MAX_BOWL_PARTS = 10;
export const MAX_BEHIND_MOMENTS = 6;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Tối đa ${max} ký tự`)
    .transform((value) => value || null);

const required = (label: string, max: number) =>
  z.string().trim().min(1, `Nhập ${label}`).max(max, `Tối đa ${max} ký tự`);

const optionalId = z
  .string()
  .trim()
  .transform((value) => value || null)
  .pipe(idSchema.nullable());

/** Ô ẩn chứa JSON (mảng) → giá trị; JSON hỏng → một lỗi dễ hiểu thay vì lỗi kỹ thuật. */
const jsonArray = <T extends z.ZodType>(item: T, max: number, tooMany: string) =>
  z
    .string()
    .transform((value, ctx) => {
      if (!value.trim()) return [];
      try {
        return JSON.parse(value) as unknown;
      } catch {
        ctx.addIssue({ code: "custom", message: "Dữ liệu không hợp lệ, hãy tải lại trang" });
        return z.NEVER;
      }
    })
    .pipe(z.array(item).max(max, tooMany));

/** Toạ độ % trên ảnh, làm tròn 0,1 cho gọn. */
const percent = z
  .number()
  .finite()
  .min(0)
  .max(100)
  .transform((value) => Math.round(value * 10) / 10);

export const bowlPartSchema = z.object({
  x: percent,
  y: percent,
  nameVi: required("tên phần", 40),
  nameEn: optionalText(40),
  factVi: required("một câu giới thiệu", 220),
  factEn: optionalText(220),
  menuItemId: optionalId,
});

export const bowlSettingSchema = z.object({
  bowlImageId: optionalId,
  bowlTitleVi: optionalText(80),
  bowlTitleEn: optionalText(80),
  bowlIntroVi: optionalText(240),
  bowlIntroEn: optionalText(240),
  bowlItemId: optionalId,
  parts: jsonArray(bowlPartSchema, MAX_BOWL_PARTS, `Tối đa ${MAX_BOWL_PARTS} điểm chạm`),
});

export type BowlSettingInput = z.infer<typeof bowlSettingSchema>;
export type BowlPartInput = z.infer<typeof bowlPartSchema>;

export function readBowlForm(formData: FormData) {
  return {
    bowlImageId: text(formData, "bowlImageId"),
    bowlTitleVi: text(formData, "bowlTitleVi"),
    bowlTitleEn: text(formData, "bowlTitleEn"),
    bowlIntroVi: text(formData, "bowlIntroVi"),
    bowlIntroEn: text(formData, "bowlIntroEn"),
    bowlItemId: text(formData, "bowlItemId"),
    parts: text(formData, "parts"),
  };
}

export const behindMomentSchema = z.object({
  timeVi: optionalText(24),
  timeEn: optionalText(24),
  titleVi: required("tiêu đề khoảnh khắc", 80),
  titleEn: optionalText(80),
  textVi: required("đoạn kể", 400),
  textEn: optionalText(400),
  imageId: optionalId,
});

export const behindSettingSchema = z.object({
  behindTitleVi: optionalText(80),
  behindTitleEn: optionalText(80),
  moments: jsonArray(behindMomentSchema, MAX_BEHIND_MOMENTS, `Tối đa ${MAX_BEHIND_MOMENTS} khoảnh khắc`),
});

export type BehindSettingInput = z.infer<typeof behindSettingSchema>;
export type BehindMomentInput = z.infer<typeof behindMomentSchema>;

export function readBehindForm(formData: FormData) {
  return {
    behindTitleVi: text(formData, "behindTitleVi"),
    behindTitleEn: text(formData, "behindTitleEn"),
    moments: text(formData, "moments"),
  };
}

/**
 * Lỗi của một dòng trong danh sách JSON → "Điểm 2: Nhập tên phần" để chủ quán biết sửa ở đâu.
 * `label` là tên một dòng ("Điểm", "Khoảnh khắc").
 */
export function listErrorMessage(error: z.ZodError, label: string): string {
  const issue = error.issues[0];
  if (!issue) return "Kiểm tra lại dữ liệu.";
  const index = issue.path.find((part) => typeof part === "number");
  return typeof index === "number" ? `${label} ${index + 1}: ${issue.message}` : issue.message;
}
