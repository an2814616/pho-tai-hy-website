import { createAuthClient } from "better-auth/react";

/** Client Better Auth cho form đăng nhập / nút đăng xuất (gọi /api/auth/*, cùng origin). */
export const authClient = createAuthClient();
