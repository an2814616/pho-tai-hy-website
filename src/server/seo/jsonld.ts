import { isDishIndexable } from "@/lib/dish-seo";
import { DAY_NAMES, formatMinute } from "@/lib/hours";
import { formatPrice, homePath, menuItemPath, menuPath, pick, postPath, ui, type Lang } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
import { menuPriceRange } from "@/lib/menu-price";
import { SEED_ADDRESS, SEED_PHONE } from "@/lib/placeholders";
import { metaText } from "@/lib/post-body";
import { absoluteUrl } from "@/lib/site-url";
import type { PublicBranch } from "@/server/dal/branch";
import type { PublicMenuCategory, PublicMenuItem } from "@/server/dal/menu";
import type { PublicPostDetail } from "@/server/dal/posts";
import type { PublicSiteSetting } from "@/server/dal/site";


type Json = Record<string, unknown>;

/** Tỉnh / thành = phần cuối địa chỉ trong CMS ("Số 1 Đường A, Phường B, Cần Thơ"); chỉ một phần → không đoán. */
function locality(address: string): { addressLocality?: string } {
  const parts = address.split(",").map((part) => part.trim()).filter(Boolean);
  return parts.length > 1 ? { addressLocality: parts.at(-1) } : {};
}

/** "Số 1 Đường A, Phường B" – bỏ tỉnh / thành vì đã có trong addressLocality. */
const street = (address: string) => {
  const parts = address.split(",").map((part) => part.trim()).filter(Boolean);
  return parts.length > 1 ? parts.slice(0, -1).join(", ") : address;
};

/** Số quốc tế cho máy đọc: "0852 658 865" → "+84852658865". */
const internationalPhone = (phone: string) => phone.replace(/\D/g, "").replace(/^0/, "+84");

const time = (minute: number) => formatMinute(minute % 1440);

/** Giờ tuần (gộp các ngày cùng khung giờ) + ngày đặc biệt sắp tới (đóng cửa = 00:00–00:00 theo schema.org). */
function openingHours(branch: PublicBranch, today: string): Json[] {
  const groups = new Map<string, string[]>();
  for (const day of branch.openingHours) {
    if (day.isClosed) continue;
    const key = `${time(day.opensMinute)}-${time(day.closesMinute)}`;
    groups.set(key, [...(groups.get(key) ?? []), DAY_NAMES.en[day.dayOfWeek]]);
  }
  const weekly = [...groups].map(([key, days]) => {
    const [opens, closes] = key.split("-");
    return { "@type": "OpeningHoursSpecification", dayOfWeek: days, opens, closes };
  });
  const special = branch.specialHours
    .filter((s) => s.date >= today)
    .map((s) => {
      const closed = s.isClosed || s.opensMinute === null || s.closesMinute === null;
      return {
        "@type": "OpeningHoursSpecification",
        validFrom: s.date,
        validThrough: s.date,
        opens: closed ? "00:00" : time(s.opensMinute!),
        closes: closed ? "00:00" : time(s.closesMinute!),
      };
    });
  return [...weekly, ...special];
}

/** Định danh `Menu`: `Restaurant.hasMenu` (trang chủ, Liên hệ) trỏ về đúng thực đơn trên trang Thực đơn. */
const menuId = (lang: Lang) => absoluteUrl(`${menuPath(lang)}#menu`);

/** Khoảng giá thực đơn cho `priceRange`, vd. "35.000đ – 80.000đ" (chuỗi tự do theo schema.org). */
function priceRange(categories: PublicMenuCategory[], lang: Lang): string | null {
  const range = menuPriceRange(categories);
  if (!range) return null;
  const { low, high } = range;
  return low === high ? formatPrice(low, lang) : `${formatPrice(low, lang)} – ${formatPrice(high, lang)}`;
}

/**
 * schema.org `Restaurant` cho trang chủ và Liên hệ. Bỏ địa chỉ / SĐT nếu còn là giá trị mẫu.
 * `geo` (toạ độ quán) + `priceRange` (từ thực đơn) giúp Google Maps / kết quả tìm "phở Cần Thơ" hiện đủ thông tin.
 */
export function restaurantJsonLd(
  branch: PublicBranch,
  site: PublicSiteSetting | null,
  lang: Lang,
  today: string,
  categories: PublicMenuCategory[] = [],
): Json {
  const range = priceRange(categories, lang);
  const sameAs = [site?.facebookUrl, site?.instagramUrl, site?.tiktokUrl].filter(Boolean);
  const hero = site?.heroImage;
  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    "@id": absoluteUrl("/#restaurant"),
    name: branch.name,
    // Tên không dấu: khách nước ngoài gõ, và tránh lẫn với quán "Phở Tài".
    alternateName: ["Pho Tai Hy", "Phở Tài Hy Cần Thơ"],
    url: absoluteUrl(homePath[lang]),
    logo: absoluteUrl("/images/logo.png"),
    servesCuisine: lang === "vi" ? "Phở, món Việt" : "Pho, Vietnamese",
    hasMenu: { "@type": "Menu", "@id": menuId(lang), url: absoluteUrl(menuPath(lang)) },
    currenciesAccepted: "VND",
    acceptsReservations: true,
    amenityFeature: [
      { "@type": "LocationFeatureSpecification", name: lang === "vi" ? "Chỗ đậu ô tô" : "Car parking", value: true },
    ],
    ...(branch.address !== SEED_ADDRESS && {
      address: { "@type": "PostalAddress", streetAddress: street(branch.address), ...locality(branch.address), addressCountry: "VN" },
    }),
    ...(branch.phone !== SEED_PHONE && { telephone: internationalPhone(branch.phone) }),
    ...(branch.googleMapsUrl && { hasMap: branch.googleMapsUrl }),
    ...(branch.latitude != null &&
      branch.longitude != null && {
        geo: { "@type": "GeoCoordinates", latitude: branch.latitude, longitude: branch.longitude },
      }),
    ...(range && { priceRange: range }),
    ...(hero && { image: absoluteUrl(mediaUrl(hero.storageKey, Math.max(...hero.widths))) }),
    ...(site?.establishedYear && { foundingDate: String(site.establishedYear) }),
    ...(sameAs.length > 0 && { sameAs }),
    ...(site && { description: pick(site.seoDescriptionVi ?? site.heroTextVi, site.seoDescriptionEn ?? site.heroTextEn, lang) }),
    openingHoursSpecification: openingHours(branch, today),
  };
}

/** schema.org `Menu` → `MenuSection` → `MenuItem` (giá VND). Món hết hàng tạm thời vẫn liệt kê. */
export function menuJsonLd(categories: PublicMenuCategory[], lang: Lang): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Menu",
    "@id": menuId(lang),
    name: `${ui[lang].menu} ${ui[lang].siteName}`,
    url: absoluteUrl(menuPath(lang)),
    inLanguage: lang,
    hasMenuSection: categories.map((c) => ({
      "@type": "MenuSection",
      name: pick(c.nameVi, c.nameEn, lang),
      hasMenuItem: c.items.map((item) => ({
        "@type": "MenuItem",
        name: pick(item.nameVi, item.nameEn, lang),
        ...(item.descriptionVi && { description: pick(item.descriptionVi, item.descriptionEn, lang) }),
        // Trang món noindex (mỏng / topping) → không trỏ tới.
        ...(isDishIndexable({ ...item, hasImage: item.image !== null, layout: c.layout }, lang) && { url: absoluteUrl(menuItemPath(lang, item.slug)) }),
        ...(item.image && { image: absoluteUrl(mediaUrl(item.image.storageKey, Math.max(...item.image.widths))) }),
        offers: item.priceMax
          ? { "@type": "AggregateOffer", lowPrice: item.price, highPrice: item.priceMax, priceCurrency: "VND" }
          : { "@type": "Offer", price: item.price, priceCurrency: "VND" },
      })),
    })),
  };
}

/** schema.org `BreadcrumbList`: Trang chủ › … (`trail` không gồm Trang chủ). */
export function faqJsonLd(items: { q: string; a: string }[], lang: Lang): Json {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: lang,
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export function breadcrumbJsonLd(pages: { name: string; path: string }[], lang: Lang): Json {
  const trail = [{ name: ui[lang].home, path: homePath[lang] }, ...pages];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map(({ name, path }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: absoluteUrl(path),
    })),
  };
}

/** Trang món: Trang chủ › Thực đơn › tên món. */
export function dishBreadcrumbJsonLd(item: Pick<PublicMenuItem, "slug" | "nameVi" | "nameEn">, lang: Lang): Json {
  return breadcrumbJsonLd(
    [
      { name: ui[lang].menu, path: menuPath(lang) },
      { name: pick(item.nameVi, item.nameEn, lang), path: menuItemPath(lang, item.slug) },
    ],
    lang,
  );
}

/** schema.org `WebSite` (trang chủ): tên trang Google hiện trên kết quả tìm kiếm. */
export function webSiteJsonLd(lang: Lang): Json {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": absoluteUrl("/#website"),
    name: ui[lang].siteName,
    url: absoluteUrl(homePath.vi),
    inLanguage: lang,
    publisher: { "@id": absoluteUrl("/#restaurant") },
  };
}

/** schema.org `NewsArticle` cho trang chi tiết bài (tin tức / ưu đãi); tác giả + nhà xuất bản = quán. */
export function newsArticleJsonLd(post: PublicPostDetail, lang: Lang, siteName: string): Json {
  const cover = post.coverImage;
  const publisher = { "@type": "Organization", "@id": absoluteUrl("/#restaurant"), name: siteName };
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: pick(post.titleVi, post.titleEn, lang).slice(0, 110),
    description: metaText(pick(post.excerptVi, post.excerptEn, lang)),
    url: absoluteUrl(postPath(lang, post.slug)),
    mainEntityOfPage: absoluteUrl(postPath(lang, post.slug)),
    inLanguage: lang,
    ...(post.publishedAt && { datePublished: post.publishedAt.toISOString() }),
    dateModified: post.updatedAt.toISOString(),
    ...(cover && { image: absoluteUrl(mediaUrl(cover.storageKey, Math.max(...cover.widths))) }),
    author: publisher,
    publisher,
  };
}

/** JSON an toàn để nhúng vào <script>: thoát "<" để nội dung CMS không đóng được thẻ script. */
export function serializeJsonLd(data: Json): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
