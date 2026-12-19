import { io } from "next/cache";
import { isDishIndexable } from "@/lib/dish-seo";
import type { Lang } from "@/lib/i18n";
import { postHasLang } from "@/lib/post-seo";
import { db } from "@/server/db";

const LANGS: Lang[] = ["vi", "en"];

/**
 * Món và bài đang công khai cho sitemap.xml (cùng điều kiện với trang công khai). Đọc lúc request.
 * `items` chỉ gồm món đủ nội dung để lập chỉ mục, kèm ngôn ngữ nào đủ (isDishIndexable); `menuUpdatedAt` tính mọi món vì chúng nằm trên trang
 * Thực đơn.
 */
export async function getSitemapData() {
  await io();
  const now = new Date();
  const [visibleItems, categories, posts] = await Promise.all([
    db.menuItem.findMany({
      where: { isActive: true, category: { isActive: true } },
      orderBy: [{ displayOrder: "asc" }, { nameVi: "asc" }],
      select: {
        slug: true,
        updatedAt: true,
        imageId: true,
        descriptionVi: true,
        descriptionEn: true,
        category: { select: { layout: true } },
      },
    }),
    db.menuCategory.findMany({ where: { isActive: true }, select: { updatedAt: true } }),
    db.post.findMany({
      where: { status: "PUBLISHED", publishedAt: { lte: now } },
      orderBy: { publishedAt: "desc" },
      select: { slug: true, updatedAt: true, titleEn: true, bodyEn: true },
    }),
  ]);
  const times = [...visibleItems, ...categories].map((row) => row.updatedAt.getTime());
  return {
    items: visibleItems
      .map((item) => ({
        slug: item.slug,
        updatedAt: item.updatedAt,
        langs: LANGS.filter((lang) =>
          isDishIndexable({ ...item, hasImage: item.imageId !== null, layout: item.category.layout }, lang),
        ),
      }))
      .filter((item) => item.langs.length > 0),
    posts: posts.map((post) => ({
      slug: post.slug,
      updatedAt: post.updatedAt,
      langs: LANGS.filter((lang) => postHasLang(post, lang)),
    })),
    menuUpdatedAt: times.length > 0 ? new Date(Math.max(...times)) : undefined,
  };
}
