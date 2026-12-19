import type { Metadata } from "next";
import { isDishIndexable } from "@/lib/dish-seo";
import { formatPrice, langAlternates, menuItemPath, menuPath, pick, ui, type Lang } from "@/lib/i18n";
import { menuPriceRange } from "@/lib/menu-price";
import { SEED_ADDRESS } from "@/lib/placeholders";
import { metaText } from "@/lib/post-body";
import { getMainBranch } from "@/server/dal/branch";
import { getPublicMenu, getPublicMenuItem } from "@/server/dal/menu";

const DESCRIPTION_MAX = 160;

/** Địa chỉ quán để ghép vào mô tả; còn là giá trị mẫu → bỏ. */
export async function shopAddress(): Promise<string | null> {
  const branch = await getMainBranch();
  return branch && branch.address !== SEED_ADDRESS ? branch.address : null;
}

/**
 * Metadata trang Thực đơn vi/en – ghép từ dữ liệu CMS (có cache). Không khai báo `openGraph`: khai báo ở trang con
 * thay cả khối `openGraph` của layout; title/description Next tự chép sang thẻ og.
 */
export async function menuMetadata(lang: Lang): Promise<Metadata> {
  const [categories, address] = await Promise.all([getPublicMenu(), shopAddress()]);
  const vi = lang === "vi";
  const names = categories
    .filter((category) => category.layout !== "PRICE_TAGS")
    .map((category) => pick(category.nameVi, category.nameEn, lang))
    .join(", ");
  const range = menuPriceRange(categories);
  const low = range && formatPrice(range.low, lang);
  const high = range && formatPrice(range.high, lang);
  const prices = range && (low === high ? low : vi ? `từ ${low} đến ${high}` : `from ${low} to ${high}`);
  const base = [
    `${vi ? "Thực đơn" : "Menu at"} ${ui[lang].siteName}${names && `: ${names}`}.`,
    ui[lang].brothStory,
    prices && `${vi ? "Giá" : "Prices"} ${prices}.`,
  ]
    .filter(Boolean)
    .join(" ");
  const withAddress = address && `${base} ${vi ? "Địa chỉ" : "Address"}: ${address}.`;
  // Google cắt mô tả khoảng 160 ký tự → quá dài thì bỏ câu địa chỉ (địa chỉ đã có trên trang và trong JSON-LD).
  const description = withAddress && withAddress.length <= DESCRIPTION_MAX ? withAddress : base;
  return {
    title: vi ? "Thực đơn & bảng giá phở bò tại Cần Thơ" : "Beef pho menu & prices in Can Tho",
    description,
    alternates: langAlternates(lang, menuPath("vi"), menuPath("en")),
  };
}

/** Metadata trang chi tiết món vi/en (dùng chung cho trang đầy đủ và bảng trượt). */
export async function menuItemMetadata(slug: string, lang: Lang): Promise<Metadata> {
  const item = await getPublicMenuItem(slug);
  if (!item) return { robots: { index: false } };

  const vi = lang === "vi";
  const content = { ...item, hasImage: item.image !== null, layout: item.category.layout };
  const indexable = isDishIndexable(content, lang);
  const alternates = langAlternates(lang, menuItemPath("vi", item.slug), menuItemPath("en", item.slug));
  const name = pick(item.nameVi, item.nameEn, lang);
  const price = formatPrice(item.price, lang, item.priceMax);
  const address = await shopAddress();
  const fallback = [
    `${name} ${vi ? "tại" : "at"} ${ui[lang].siteName}${address ? `, ${address}` : ""}.`,
    `${vi ? "Giá" : "Price"} ${price}.`,
  ].join(" ");
  return {
    title: `${name} – ${price}`,
    description: metaText(pick(item.descriptionVi, item.descriptionEn, lang)) || fallback,
    // hreflang chỉ khi cả hai bản đều được lập chỉ mục (không trỏ sang trang noindex).
    alternates: isDishIndexable(content, "vi") && isDishIndexable(content, "en") ? alternates : { canonical: alternates.canonical },
    // Trang mỏng (chưa ảnh / mô tả ngắn / topping) → không lập chỉ mục; tên và giá đã có trên trang Thực đơn.
    ...(!indexable && { robots: { index: false, follow: true } }),
  };
}
