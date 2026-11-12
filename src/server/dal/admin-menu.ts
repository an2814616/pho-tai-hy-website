import { requireUser } from "@/server/auth/session";
import { db } from "@/server/db";

/**
 * Đọc thực đơn cho CMS: lấy CẢ danh mục / món đang ẩn.
 * Mỗi hàm tự kiểm tra đăng nhập (DAL), không dựa vào layout hay proxy.
 */
export async function getAdminCategories() {
  await requireUser();
  return db.menuCategory.findMany({
    orderBy: [{ displayOrder: "asc" }, { nameVi: "asc" }],
    select: {
      id: true,
      nameVi: true,
      nameEn: true,
      slug: true,
      isActive: true,
      _count: { select: { items: true } },
    },
  });
}

export async function getAdminCategory(id: string) {
  await requireUser();
  return db.menuCategory.findUnique({
    where: { id },
    select: {
      id: true,
      nameVi: true,
      nameEn: true,
      slug: true,
      isActive: true,
      _count: { select: { items: true } },
    },
  });
}

export type AdminCategory = NonNullable<Awaited<ReturnType<typeof getAdminCategory>>>;
