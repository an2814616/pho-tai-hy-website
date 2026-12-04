import { io } from "next/cache";
import { db } from "@/server/db";

/**
 * Món và bài đang công khai cho sitemap.xml (cùng điều kiện với trang công khai). Đọc lúc request.
 * `items` bỏ topping (danh mục Thẻ giá – trang món noindex); `menuUpdatedAt` tính cả topping vì chúng nằm trên trang
 * Thực đơn.
 */
export async function getSitemapData() {
  await io();
  const now = new Date();
  const [visibleItems, categories, posts] = await Promise.all([
    db.menuItem.findMany({
      where: { isActive: true, category: { isActive: true } },
      orderBy: [{ displayOrder: "asc" }, { nameVi: "asc" }],
      select: { slug: true, updatedAt: true, category: { select: { layout: true } } },
    }),
    db.menuCategory.findMany({ where: { isActive: true }, select: { updatedAt: true } }),
    db.post.findMany({
      where: { status: "PUBLISHED", publishedAt: { lte: now } },
      orderBy: { publishedAt: "desc" },
      select: { slug: true, updatedAt: true },
    }),
  ]);
  const times = [...visibleItems, ...categories].map((row) => row.updatedAt.getTime());
  return {
    items: visibleItems.filter((item) => item.category.layout !== "PRICE_TAGS"),
    posts,
    menuUpdatedAt: times.length > 0 ? new Date(Math.max(...times)) : undefined,
  };
}
