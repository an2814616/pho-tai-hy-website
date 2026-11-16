import { z } from "zod";
import { MIN_PASSWORD_LENGTH } from "@/server/auth";
import { text } from "@/server/menu/schemas";

export const ROLE_LABEL = { ADMIN: "Chủ quán (ADMIN)", EDITOR: "Biên tập (EDITOR)" } as const;

const name = z.string().trim().min(1, "Nhập tên").max(80, "Tối đa 80 ký tự");
const role = z.enum(["ADMIN", "EDITOR"], "Chọn vai trò");

export const createUserSchema = z.object({
  name,
  email: z.string().trim().toLowerCase().pipe(z.email("Email không hợp lệ").max(254)),
  role,
});

export const updateUserSchema = z.object({ name, role });

export function readUserForm(formData: FormData) {
  return { name: text(formData, "name"), email: text(formData, "email"), role: text(formData, "role") };
}

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Nhập mật khẩu hiện tại"),
    newPassword: z
      .string()
      .min(MIN_PASSWORD_LENGTH, `Mật khẩu mới tối thiểu ${MIN_PASSWORD_LENGTH} ký tự`)
      .max(128, "Tối đa 128 ký tự"),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "Hai lần nhập không khớp" })
  .refine((v) => v.newPassword !== v.currentPassword, { path: ["newPassword"], message: "Mật khẩu mới phải khác mật khẩu cũ" });

/** Cách đặt mật khẩu khi ADMIN tạo / đặt lại tài khoản: tự nhập (mặc định) hoặc hệ thống sinh ngẫu nhiên. */
export const passwordModeSchema = z.enum(["manual", "generate"], "Chọn cách đặt mật khẩu");
export type PasswordMode = z.infer<typeof passwordModeSchema>;

/** Mật khẩu ADMIN tự đặt cho người khác: cùng độ dài tối thiểu với đổi mật khẩu, nhập lại phải khớp. Không trim. */
export const manualPasswordSchema = z
  .object({
    password: z
      .string()
      .min(MIN_PASSWORD_LENGTH, `Mật khẩu tối thiểu ${MIN_PASSWORD_LENGTH} ký tự`)
      .max(128, "Tối đa 128 ký tự"),
    passwordConfirm: z.string(),
  })
  .refine((v) => v.password === v.passwordConfirm, { path: ["passwordConfirm"], message: "Hai lần nhập không khớp" });

/** Đọc lựa chọn mật khẩu từ form (giữ nguyên khoảng trắng trong mật khẩu). */
export function readPasswordForm(formData: FormData) {
  return {
    passwordMode: text(formData, "passwordMode"),
    password: text(formData, "password"),
    passwordConfirm: text(formData, "passwordConfirm"),
  };
}
