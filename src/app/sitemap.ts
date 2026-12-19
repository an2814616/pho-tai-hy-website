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
 * `langs`: chỉ liệt kê các ngôn ngữ này (trang món mỏng ở một ngôn ngữ) – một ngôn ngữ thì không hreflang.
 * Bản EN đang tạm ẩn (`ENGLISH_ENABLED`) → chỉ liệt kê bản tiếng Việt, không hreflang.
 */
function pair(path: PathFn, lastModified?: Date, langs: readonly Lang[] = ["vi", "en"]): MetadataRoute.Sitemap {
  const shown = ENGLISH_ENABLED ? langs : langs.filter((lang) => lang === "vi");
  const languages = { vi: absoluteUrl(path("vi")), en: absoluteUrl(path("en")) };
  return shown.map((lang) => ({
    url: absoluteUrl(path(lang)),
    ...(lastModified && { lastModified }),
    ...(shown.length > 1 && { alternates: { languages } }),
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
    ...items.flatMap((i) => pair((l) => menuItemPath(l, i.slug), i.updatedAt, i.langs)),
    ...posts.flatMap((p) => pair((l) => postPath(l, p.slug), p.updatedAt)),
  ];
}
