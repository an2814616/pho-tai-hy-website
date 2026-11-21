import { shopNow } from "@/lib/hours";
import { connection } from "next/server";
import type { Lang } from "@/lib/i18n";
import { getMainBranch } from "@/server/dal/branch";
import { getPublicMenu } from "@/server/dal/menu";
import { getSiteSetting } from "@/server/dal/site";
import { menuJsonLd, restaurantJsonLd, serializeJsonLd } from "@/server/seo/jsonld";

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}

/** JSON-LD `Restaurant` (trang chủ, Liên hệ). Đọc DB lúc request → đặt trong `<Suspense fallback={null}>`. */
export async function RestaurantStructuredData({ lang }: { lang: Lang }) {
  await connection(); // giờ mở cửa / ngày hôm nay tính theo lúc khách xem, không theo lúc build
  const [branch, site, categories] = await Promise.all([getMainBranch(), getSiteSetting(), getPublicMenu()]);
  if (!branch) return null;
  return <JsonLd data={restaurantJsonLd(branch, site, lang, shopNow().date, categories)} />;
}

/** JSON-LD `Menu` (trang Thực đơn). */
export async function MenuStructuredData({ lang }: { lang: Lang }) {
  const categories = await getPublicMenu();
  if (categories.length === 0) return null;
  return <JsonLd data={menuJsonLd(categories, lang)} />;
}
