import type { CategoryLayout } from "@/lib/menu-layout";
import type { MediaImage } from "@/lib/media";
import type { PublicOptionGroup } from "@/lib/menu-options";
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
  /** Giá cao nhất – món nhiều lựa chọn ("55K–65K"); null = một giá. */
  priceMax: number | null;
  isAvailable: boolean;
  isFeatured: boolean;
  image: MediaImage | null;
};

export type PublicMenuCategory = {
  id: string;
  slug: string;
  nameVi: string;
  nameEn: string | null;
  /** Kiểu hiển thị chọn trong CMS – xem menuSheet */
  layout: CategoryLayout;
  items: PublicMenuItem[];
  /** Nhóm tuỳ chọn đang bật của danh mục (chỉ nhóm có lựa chọn) – ADR 0004 */
  optionGroups: PublicOptionGroup[];
};

/** Nhóm tuỳ chọn đang bật của một danh mục, theo thứ tự hiển thị. */
export const optionGroupsSelect = {
  where: { isActive: true },
  orderBy: [{ displayOrder: "asc" as const }, { nameVi: "asc" as const }],
  select: {
    id: true,
    nameVi: true,
    nameEn: true,
    maxSelect: true,
    options: {
      orderBy: [{ displayOrder: "asc" as const }, { nameVi: "asc" as const }],
      select: { id: true, nameVi: true, nameEn: true, price: true, isAvailable: true },
    },
  },
};

/** Bỏ nhóm chưa có lựa chọn nào (không hỏi khách nhóm rỗng). */
export function withOptions(groups: PublicOptionGroup[]): PublicOptionGroup[] {
  return groups.filter((group) => group.options.length > 0);
}

const publicMenuItemSelect = {
  id: true,
  slug: true,
  nameVi: true,
  nameEn: true,
  descriptionVi: true,
  descriptionEn: true,
  price: true,
  priceMax: true,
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
      layout: true,
      items: {
        where: { isActive: true },
        orderBy: [{ displayOrder: "asc" }, { nameVi: "asc" }],
        select: publicMenuItemSelect,
      },
      optionGroups: optionGroupsSelect,
    },
  });
  return categories
    .filter((category) => category.items.length > 0)
    .map((category) => ({ ...category, optionGroups: withOptions(category.optionGroups) }));
}

export type PublicMenuItemDetail = PublicMenuItem & {
  category: {
    slug: string;
    nameVi: string;
    nameEn: string | null;
    layout: CategoryLayout;
    optionGroups: PublicOptionGroup[];
  };
};

/**
 * Một món theo slug, chỉ khi món và danh mục đều đang hiển thị; không có → `null`.
 * Có cache theo slug: `generateMetadata` và trang dùng chung một lần truy vấn.
 */
export async function getPublicMenuItem(slug: string): Promise<PublicMenuItemDetail | null> {
  "use cache";
  cachePublicContent();
  const item = await db.menuItem.findFirst({
    where: { slug, isActive: true, category: { isActive: true } },
    select: {
      ...publicMenuItemSelect,
      category: { select: { slug: true, nameVi: true, nameEn: true, layout: true, optionGroups: optionGroupsSelect } },
    },
  });
  if (!item) return null;
  return { ...item, category: { ...item.category, optionGroups: withOptions(item.category.optionGroups) } };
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
