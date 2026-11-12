import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { recordAudit } from "@/server/audit/log";
import { db } from "@/server/db";

/** Độ dài mật khẩu tối thiểu – dùng chung cho Better Auth, form và script tạo tài khoản. */
export const MIN_PASSWORD_LENGTH = 12;

/**
 * Cấu hình Better Auth cho CMS.
 * - Biến môi trường: BETTER_AUTH_SECRET, BETTER_AUTH_URL (Better Auth tự đọc).
 * - Không cho tự đăng ký: tài khoản tạo bằng `npm run admin:create`.
 * - `role` không nhận từ client (`input: false`).
 */
export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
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
