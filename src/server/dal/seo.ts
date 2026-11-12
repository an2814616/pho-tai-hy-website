import { io } from "next/cache";
import { db } from "@/server/db";

/** Món và bài đang công khai cho sitemap.xml (cùng điều kiện với trang công khai). Đọc lúc request. */
export async function getSitemapData() {
  await io();
  const now = new Date();
  const [items, posts] = await Promise.all([
    db.menuItem.findMany({
      where: { isActive: true, category: { isActive: true } },
      orderBy: [{ displayOrder: "asc" }, { nameVi: "asc" }],
      select: { slug: true, updatedAt: true },
    }),
    db.post.findMany({
      where: { status: "PUBLISHED", publishedAt: { lte: now } },
      orderBy: { publishedAt: "desc" },
      select: { slug: true, updatedAt: true },
    }),
  ]);
  return { items, posts };
}
