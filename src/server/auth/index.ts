import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { recordAudit } from "@/server/audit/log";
import { db } from "@/server/db";

/** Độ dài mật khẩu tối thiểu – dùng chung cho Better Auth, form và script tạo tài khoản. */
export const MIN_PASSWORD_LENGTH = 12;

/**
 * Cấu hình Better Auth cho CMS.
 * - Biến môi trường: BETTER_AUTH_SECRET, BETTER_AUTH_URL (Better Auth tự đọc).
 * - Không cho tự đăng ký: tài khoản tạo ở CMS (/admin/users) hoặc `npm run admin:create`.
 * - Tài khoản bị khoá (`disabledAt`) không tạo được phiên.
 * - `role` không nhận từ client (`input: false`).
 * - Chỉ mở qua HTTP các API mà website dùng: đăng nhập, đăng xuất, đọc phiên. Còn lại tắt bằng `disabledPaths`
 *   (vd. /update-user cho tự đổi tên không qua nhật ký, /change-password vượt giới hạn nhập sai của trang Tài khoản).
 *   Gọi phía server (`auth.api.*`) không bị ảnh hưởng.
 */
export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  disabledPaths: [
    "/sign-up/email",
    "/sign-in/social",
    "/update-user",
    "/change-email",
    "/change-password",
    "/verify-password",
    "/delete-user",
    "/delete-user/callback",
    "/request-password-reset",
    "/reset-password",
    "/send-verification-email",
    "/verify-email",
    "/link-social",
    "/unlink-account",
    "/list-accounts",
    "/account-info",
    "/get-access-token",
    "/refresh-token",
    "/update-session",
    "/list-sessions",
    "/revoke-session",
    "/revoke-sessions",
    "/revoke-other-sessions",
  ],
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: MIN_PASSWORD_LENGTH,
    maxPasswordLength: 128,
  },
  user: {
    additionalFields: {
      role: { type: ["ADMIN", "EDITOR"], required: false, defaultValue: "EDITOR", input: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 ngày
    updateAge: 60 * 60 * 24, // gia hạn tối đa 1 lần/ngày
  },
  rateLimit: {
    enabled: true, // bật cả khi dev để kiểm tra được
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
    },
  },
  databaseHooks: {
    session: {
      create: {
        /** Tài khoản bị khoá → không tạo phiên (đăng nhập thất bại). */
        before: async (session) => {
          const user = await db.user.findUnique({ where: { id: session.userId }, select: { disabledAt: true } });
          if (!user || user.disabledAt) {
            throw new APIError("FORBIDDEN", { message: "Tài khoản đã bị khoá. Liên hệ chủ quán." });
          }
        },
        /** Ghi nhật ký mỗi lần đăng nhập thành công (không lưu IP / thiết bị). */
        after: async (session) => {
          try {
            const user = await db.user.findUnique({
              where: { id: session.userId },
              select: { id: true, email: true, name: true },
            });
            if (user) {
              await recordAudit(user, {
                action: "SIGN_IN",
                entityType: "User",
                entityId: user.id,
                summary: `${user.name} đăng nhập`,
              });
            }
          } catch (error) {
            // Không chặn đăng nhập vì lỗi ghi nhật ký.
            console.error("[audit] sign-in log failed", error);
          }
        },
      },
    },
  },
  telemetry: { enabled: false },
  plugins: [nextCookies()], // phải đứng cuối danh sách plugin
});

export type AuthSession = typeof auth.$Infer.Session;
