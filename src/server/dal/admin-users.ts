import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";

/** Danh sách tài khoản CMS (chỉ ADMIN): đang hoạt động trước, rồi theo tên. Không trả mật khẩu / phiên. */
export async function getAdminUsers() {
  await requireRole("ADMIN");
  const users = await db.user.findMany({
    orderBy: [{ disabledAt: { sort: "asc", nulls: "first" } }, { role: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      disabledAt: true,
      createdAt: true,
      // Chỉ phiên còn hạn (Better Auth không tự xoá phiên đã hết hạn).
      _count: { select: { sessions: { where: { expiresAt: { gt: new Date() } } } } },
    },
  });
  // Lần đăng nhập gần nhất lấy từ nhật ký (SIGN_IN), không lưu thêm dữ liệu.
  const lastSignIns = await db.auditLog.groupBy({
    by: ["userId"],
    where: { action: "SIGN_IN", userId: { in: users.map((u) => u.id) } },
    _max: { createdAt: true },
  });
  const last = new Map(lastSignIns.map((row) => [row.userId, row._max.createdAt]));
  return users.map((u) => ({ ...u, lastSignInAt: last.get(u.id) ?? null }));
}

export type AdminUserRow = Awaited<ReturnType<typeof getAdminUsers>>[number];
