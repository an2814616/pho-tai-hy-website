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
