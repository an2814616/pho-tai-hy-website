import { io } from "next/cache";
import { cache } from "react";
import type { MediaImage } from "@/lib/media";
import { db } from "@/server/db";

export type PublicMenuItem = {
  id: string;
  slug: string;
  nameVi: string;
  nameEn: string | null;
  descriptionVi: string;
  descriptionEn: string | null;
  price: number;
  isAvailable: boolean;
  isFeatured: boolean;
  image: MediaImage | null;
};

export type PublicMenuCategory = {
  id: string;
  slug: string;
  nameVi: string;
  nameEn: string | null;
  items: PublicMenuItem[];
};

const publicMenuItemSelect = {
  id: true,
  slug: true,
  nameVi: true,
  nameEn: true,
  descriptionVi: true,
  descriptionEn: true,
  price: true,
  isAvailable: true,
  isFeatured: true,
  image: {
    select: { storageKey: true, widths: true, width: true, height: true, altVi: true, altEn: true },
  },
} as const;

/**
 * Thực đơn công khai: danh mục đang hiển thị, kèm món theo thứ tự.
 * Món bị ẩn (`isActive: false`) không hiện; danh mục không còn món bị bỏ qua.
 * Món hết hàng vẫn hiện (gắn nhãn "Hết món").
 * Đọc lúc có request (`io()`), nên phải gọi bên trong `<Suspense>`.
 * `cache`: trang Thực đơn và JSON-LD dùng chung một lần đọc.
 */
export const getPublicMenu = cache(async (): Promise<PublicMenuCategory[]> => {
  await io();
  const categories = await db.menuCategory.findMany({
    where: { isActive: true },
    orderBy: [{ displayOrder: "asc" }, { nameVi: "asc" }],
    select: {
      id: true,
      slug: true,
      nameVi: true,
      nameEn: true,
      items: {
        where: { isActive: true },
        orderBy: [{ displayOrder: "asc" }, { nameVi: "asc" }],
        select: publicMenuItemSelect,
      },
    },
  });
  return categories.filter((category) => category.items.length > 0);
});

export type PublicMenuItemDetail = PublicMenuItem & {
  category: { slug: string; nameVi: string; nameEn: string | null };
};

/**
 * Một món theo slug, chỉ khi món và danh mục đều đang hiển thị; không có → `null`.
 * Bọc `cache` để `generateMetadata` và trang dùng chung một lần truy vấn.
 */
export const getPublicMenuItem = cache(
  async (slug: string): Promise<PublicMenuItemDetail | null> => {
    await io();
    return db.menuItem.findFirst({
      where: { slug, isActive: true, category: { isActive: true } },
      select: {
        ...publicMenuItemSelect,
        category: { select: { slug: true, nameVi: true, nameEn: true } },
      },
    });
  },
);

/**
 * Món cho trang chủ: món ★ nổi bật (đang hiển thị, theo thứ tự thực đơn); chưa đánh dấu món nào
 * thì lấy các món đầu thực đơn. Tối đa `limit` món.
 */
export async function getSignatureItems(limit = 6): Promise<PublicMenuItem[]> {
  await io();
  const visible = { isActive: true, category: { isActive: true } };
  const orderBy = [{ category: { displayOrder: "asc" as const } }, { displayOrder: "asc" as const }];
  const featured = await db.menuItem.findMany({
    where: { ...visible, isFeatured: true },
    orderBy,
    take: limit,
    select: publicMenuItemSelect,
  });
  if (featured.length > 0) return featured;
  return db.menuItem.findMany({ where: visible, orderBy, take: limit, select: publicMenuItemSelect });
}
