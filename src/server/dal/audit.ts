import { z } from "zod";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";

export const AUDIT_PAGE_SIZE = 50;

export const ENTITY_TYPES = {
  MenuItem: "Món",
  MenuCategory: "Danh mục",
  MediaAsset: "Ảnh",
  Branch: "Chi nhánh & giờ mở cửa",
  SiteSetting: "Nội dung website",
  Post: "Bài viết & khuyến mãi",
  User: "Đăng nhập / tài khoản",
  Order: "Đơn hàng",
} as const;

const filterSchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
  user: z.email().max(254).optional().catch(undefined),
  type: z.enum(Object.keys(ENTITY_TYPES) as [keyof typeof ENTITY_TYPES]).optional().catch(undefined),
});

export type AuditFilter = z.infer<typeof filterSchema>;

/** Đọc bộ lọc từ query string; giá trị sai → bỏ qua (không lỗi). */
export function parseAuditFilter(params: Record<string, string | string[] | undefined>): AuditFilter {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  return filterSchema.parse({
    page: first(params.page),
    user: first(params.user) || undefined,
    type: first(params.type) || undefined,
  });
}

/** Nhật ký thao tác, mới nhất trước. Chỉ ADMIN. */
export async function getAuditLogs(filter: AuditFilter) {
  await requireRole("ADMIN");
  const where = {
    ...(filter.user ? { userEmail: filter.user } : {}),
    ...(filter.type ? { entityType: filter.type } : {}),
  };
  const [rows, total] = await Promise.all([
    db.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (filter.page - 1) * AUDIT_PAGE_SIZE,
      take: AUDIT_PAGE_SIZE,
      select: {
        id: true,
        createdAt: true,
        userEmail: true,
        userName: true,
        action: true,
        entityType: true,
        summary: true,
        changes: true,
      },
    }),
    db.auditLog.count({ where }),
  ]);
  return { rows, total, pageCount: Math.max(1, Math.ceil(total / AUDIT_PAGE_SIZE)) };
}

/** Danh sách người đã có thao tác (cho bộ lọc). Chỉ ADMIN. */
export async function getAuditActors() {
  await requireRole("ADMIN");
  return db.auditLog.findMany({
    distinct: ["userEmail"],
    orderBy: { userEmail: "asc" },
    select: { userEmail: true, userName: true },
  });
}
