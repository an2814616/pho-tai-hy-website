import type { MediaImage } from "@/lib/media";
import { db } from "@/server/db";
import { cachePublicContent } from "@/server/public-cache";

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
 * Có cache (src/server/public-cache.ts): trang Thực đơn và JSON-LD dùng chung, nằm sẵn trong khung tĩnh.
 */
export async function getPublicMenu(): Promise<PublicMenuCategory[]> {
  "use cache";
  cachePublicContent();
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
}

export type PublicMenuItemDetail = PublicMenuItem & {
  category: { slug: string; nameVi: string; nameEn: string | null };
};

/**
 * Một món theo slug, chỉ khi món và danh mục đều đang hiển thị; không có → `null`.
 * Có cache theo slug: `generateMetadata` và trang dùng chung một lần truy vấn.
 */
export async function getPublicMenuItem(slug: string): Promise<PublicMenuItemDetail | null> {
  "use cache";
  cachePublicContent();
  return db.menuItem.findFirst({
    where: { slug, isActive: true, category: { isActive: true } },
    select: {
      ...publicMenuItemSelect,
      category: { select: { slug: true, nameVi: true, nameEn: true } },
    },
  });
}

/**
 * Món cho trang chủ: món ★ nổi bật (đang hiển thị, theo thứ tự thực đơn); chưa đánh dấu món nào
 * thì lấy các món đầu thực đơn. Tối đa `limit` món.
 */
export async function getSignatureItems(limit = 6): Promise<PublicMenuItem[]> {
  "use cache";
  cachePublicContent();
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
