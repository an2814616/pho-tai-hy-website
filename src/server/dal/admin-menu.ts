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
      layout: true,
      _count: { select: { items: true } },
    },
  });
}

export type AdminCategory = NonNullable<Awaited<ReturnType<typeof getAdminCategory>>>;

/** Toàn bộ thực đơn cho trang CMS: danh mục kèm mọi món (kể cả ẩn). */
export async function getAdminMenu() {
  await requireUser();
  return db.menuCategory.findMany({
    orderBy: [{ displayOrder: "asc" }, { nameVi: "asc" }],
    select: {
      id: true,
      nameVi: true,
      nameEn: true,
      slug: true,
      isActive: true,
      items: {
        orderBy: [{ displayOrder: "asc" }, { nameVi: "asc" }],
        select: {
          id: true,
          nameVi: true,
          slug: true,
          price: true,
          image: { select: { storageKey: true, widths: true } },
          isActive: true,
          isAvailable: true,
          isFeatured: true,
        },
      },
    },
  });
}

export type AdminMenuCategory = Awaited<ReturnType<typeof getAdminMenu>>[number];

export async function getAdminMenuItem(id: string) {
  await requireUser();
  return db.menuItem.findUnique({
    where: { id },
    select: {
      id: true,
      nameVi: true,
      nameEn: true,
      slug: true,
      descriptionVi: true,
      descriptionEn: true,
      price: true,
      priceMax: true,
      categoryId: true,
      imageId: true,
      isActive: true,
      isAvailable: true,
      isFeatured: true,
    },
  });
}

/** Danh sách chọn danh mục trong form món. */
export async function getCategoryOptions() {
  await requireUser();
  return db.menuCategory.findMany({
    orderBy: [{ displayOrder: "asc" }, { nameVi: "asc" }],
    select: { id: true, nameVi: true, isActive: true },
  });
}

/** Nhóm tuỳ chọn món (topping / sở thích – ADR 0004) cho CMS, kèm cả nhóm đang tắt. */
export async function getAdminOptionGroups() {
  await requireUser();
  return db.menuOptionGroup.findMany({
    orderBy: [{ displayOrder: "asc" }, { nameVi: "asc" }],
    select: {
      id: true,
      nameVi: true,
      maxSelect: true,
      isActive: true,
      categories: { orderBy: { displayOrder: "asc" }, select: { id: true, nameVi: true } },
      options: {
        orderBy: [{ displayOrder: "asc" }, { nameVi: "asc" }],
        select: { id: true, nameVi: true, price: true, isAvailable: true },
      },
    },
  });
}

export async function getAdminOptionGroup(id: string) {
  await requireUser();
  return db.menuOptionGroup.findUnique({
    where: { id },
    select: {
      id: true,
      nameVi: true,
      nameEn: true,
      maxSelect: true,
      isActive: true,
      categories: { select: { id: true } },
      options: {
        orderBy: [{ displayOrder: "asc" }, { nameVi: "asc" }],
        select: { id: true, nameVi: true, nameEn: true, price: true, isAvailable: true },
      },
    },
  });
}
