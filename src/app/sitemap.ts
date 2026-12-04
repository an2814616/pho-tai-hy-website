import type { MetadataRoute } from "next";
import {
  aboutPath,
  contactPath,
  ENGLISH_ENABLED,
  faqPath,
  homePath,
  menuItemPath,
  menuPath,
  newsPath,
  postPath,
  privacyPath,
  type Lang,
} from "@/lib/i18n";
import { absoluteUrl, IS_STAGING } from "@/lib/site-url";
import { getSitemapData } from "@/server/dal/seo";

type PathFn = (lang: Lang) => string;

/**
 * Mỗi trang có bản vi + en, khai báo `alternates` hreflang (docs/requirements/SITEMAP.md).
 * Bản EN đang tạm ẩn (`ENGLISH_ENABLED`) → chỉ liệt kê bản tiếng Việt, không hreflang.
 */
function pair(path: PathFn, lastModified?: Date): MetadataRoute.Sitemap {
  if (!ENGLISH_ENABLED) return [{ url: absoluteUrl(path("vi")), ...(lastModified && { lastModified }) }];
  const languages = { vi: absoluteUrl(path("vi")), en: absoluteUrl(path("en")) };
  return (["vi", "en"] as const).map((lang) => ({
    url: absoluteUrl(path(lang)),
    ...(lastModified && { lastModified }),
    alternates: { languages },
  }));
}

/** /sitemap.xml – đọc DB lúc request nên món / bài mới hiện ngay, không cần build lại. Staging: rỗng. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (IS_STAGING) return [];
  const { items, posts, menuUpdatedAt } = await getSitemapData();
  const pages: PathFn[] = [(l) => homePath[l], newsPath, aboutPath, contactPath, faqPath, privacyPath];
  return [
    ...pair(menuPath, menuUpdatedAt),
    ...pages.flatMap((p) => pair(p)),
    ...items.flatMap((i) => pair((l) => menuItemPath(l, i.slug), i.updatedAt)),
    ...posts.flatMap((p) => pair((l) => postPath(l, p.slug), p.updatedAt)),
  ];
}
