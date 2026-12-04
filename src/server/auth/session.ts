import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/server/db";
import { auth } from "./index";

export type Role = "ADMIN" | "EDITOR";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

export const LOGIN_PATH = "/admin/login";

/**
 * Người dùng đang đăng nhập (DAL – lớp bảo vệ chính, proxy chỉ chặn sớm).
 * Đọc cookie lúc request → gọi trong `<Suspense>`. Không đăng nhập → `null`.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  // Lớp chặn thứ hai: tài khoản bị khoá sau khi đăng nhập (phiên đã xoá, nhưng cookie cache có thể còn).
  const account = await db.user.findUnique({ where: { id: session.user.id }, select: { disabledAt: true } });
  if (!account || account.disabledAt) return null;

  const { id, name, email, role } = session.user;
  return { id, name, email, role: role === "ADMIN" ? "ADMIN" : "EDITOR" };
});

/** Bắt buộc đăng nhập; chưa đăng nhập → chuyển về trang đăng nhập. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(LOGIN_PATH);
  return user;
}

/** Bắt buộc có vai trò; sai vai trò → về trang tổng quan CMS. */
export async function requireRole(role: Role): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== role) redirect("/admin");
  return user;
}
