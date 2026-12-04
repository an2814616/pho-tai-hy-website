"use server";

import { headers } from "next/headers";
import { isAPIError } from "better-auth/api";
import type { FormState } from "@/lib/form-state";
import { recordAudit } from "@/server/audit/log";
import { auth } from "@/server/auth";
import { requireUser } from "@/server/auth/session";
import { fieldErrorsOf, text } from "@/server/menu/schemas";
import {
  clearPasswordFailures,
  passwordAttemptBlockedMinutes,
  recordPasswordFailure,
} from "@/server/users/attempts";
import { changePasswordSchema } from "@/server/users/schemas";

/** Tự đổi mật khẩu (mọi vai trò). Đăng xuất các thiết bị khác, giữ phiên hiện tại. */
export async function changeOwnPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = changePasswordSchema.safeParse({
    currentPassword: text(formData, "currentPassword"),
    newPassword: text(formData, "newPassword"),
    confirmPassword: text(formData, "confirmPassword"),
  });
  // Không gửi lại mật khẩu đã nhập về trình duyệt (không có `values`).
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error) };

  const blocked = passwordAttemptBlockedMinutes(user.id);
  if (blocked > 0) {
    return { status: "error", message: `Nhập sai mật khẩu hiện tại quá nhiều lần. Thử lại sau ${blocked} phút.` };
  }

  try {
    await auth.api.changePassword({
      headers: await headers(),
      body: {
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
        revokeOtherSessions: true,
      },
    });
  } catch (error) {
    if (isAPIError(error) && (error.body as { code?: string } | undefined)?.code === "INVALID_PASSWORD") {
      recordPasswordFailure(user.id);
      return { status: "error", fieldErrors: { currentPassword: "Mật khẩu hiện tại không đúng." } };
    }
    if (isAPIError(error)) {
      console.error("[account] change password failed", error.status, (error.body as { code?: string } | undefined)?.code);
      return { status: "error", message: "Không đổi được mật khẩu. Tải lại trang rồi thử lại; nếu vẫn lỗi, đăng xuất rồi đăng nhập lại." };
    }
    throw error;
  }
  clearPasswordFailures(user.id);
  await recordAudit(user, { action: "UPDATE", entityType: "User", entityId: user.id, summary: `${user.name} đổi mật khẩu` });
  return { status: "success", message: "Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất." };
}
