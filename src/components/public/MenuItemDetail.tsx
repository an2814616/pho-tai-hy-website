import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPublicMenu, getPublicMenuItem, type PublicMenuItem } from "@/server/dal/menu";
import { getPostsAboutDish } from "@/server/dal/posts";
import { formatPrice, menuItemPath, menuPath, pick, postPath, ui, type Lang } from "@/lib/i18n";
import { PHONE_FULL_WIDTH } from "@/lib/media";
import { getOrderingSettings } from "@/server/dal/site";
import { dishBreadcrumbJsonLd } from "@/server/seo/jsonld";
import { LinkPendingHint } from "./LinkPendingHint";
import { MenuImage } from "./MenuImage";
import { ArrowRightIcon, StarAniseMotif } from "./icons";
import { AddToCartButton } from "./cart/AddToCartButton";
import { JsonLd } from "./StructuredData";

const RELATED_LIMIT = 6;

/** Metadata dùng chung cho trang chi tiết món vi/en. */
export { menuItemMetadata } from "@/server/seo/menu-metadata";

/**
 * Nội dung trang chi tiết món. Gọi trong `<Suspense>`; món không hiển thị → 404.
 * Ảnh bo góc + bóng (desktop dính khi cuộn) · thẻ thông tin trắng: danh mục, tên, nhãn, giá, mô tả,
 * nút đỏ "Thêm vào giỏ · giá" rộng hết thẻ · "Món cùng loại" (≤ 6 món, lấy từ thực đơn đã cache – không thêm truy vấn).
 * `variant="sheet"`: nằm trong bảng trượt (MenuItemSheet) – ảnh đánh dấu để "bay" từ thẻ, phần chữ hiện dần,
 * "Món cùng loại" thay món trong bảng (không thêm lịch sử → × luôn về trang đang xem).
 */
export async function MenuItemDetail({
  params,
  lang,
  variant = "page",
}: {
  params: Promise<{ slug: string }>;
  lang: Lang;
  variant?: "page" | "sheet";
}) {
  const inSheet = variant === "sheet";
  const t = ui[lang];
  const { slug } = await params;
  const [item, ordering, menu] = await Promise.all([getPublicMenuItem(slug), getOrderingSettings(), getPublicMenu()]);
  if (!item) notFound();

  const posts = await getPostsAboutDish(item.nameVi);
  const name = pick(item.nameVi, item.nameEn, lang);
  const description = pick(item.descriptionVi, item.descriptionEn, lang);
  const categoryName = pick(item.category.nameVi, item.category.nameEn, lang);
  // Món khác cùng danh mục, giữ thứ tự thực đơn trong mỗi nhóm: còn bán + có ảnh → còn bán → hết món.
  const siblings = menu.find((category) => category.slug === item.category.slug)?.items.filter((other) => other.slug !== item.slug) ?? [];
  const rank = (other: PublicMenuItem) => (other.isAvailable ? (other.image ? 0 : 1) : 2);
  const related = siblings
    .map((other, index) => ({ other, index }))
    .sort((a, b) => rank(a.other) - rank(b.other) || a.index - b.index)
    .slice(0, RELATED_LIMIT)
    .map(({ other }) => other);

  return (
    <>
      {!inSheet && <JsonLd data={dishBreadcrumbJsonLd(item, lang)} />}
      <article className={item.image ? "md:grid md:grid-cols-2 md:items-start md:gap-10 lg:gap-14" : "mx-auto max-w-2xl"}>
        {/* Chưa có ảnh → không hiện gì thay thế, thẻ thông tin nằm giữa trang. */}
        {item.image && (
          <div
            data-dish-photo-target={item.slug}
            className={`mb-5 overflow-hidden rounded-lg shadow-lift ring-1 ring-paper/10 md:sticky md:mb-0 ${inSheet ? "md:top-0" : "md:top-24"}`}
          >
            <MenuImage
              image={item.image}
              fallbackAlt={name}
              lang={lang}
              sizes={`(min-width: 768px) 560px, ${PHONE_FULL_WIDTH}`}
              priority
              className={item.isAvailable ? "" : "opacity-60 grayscale"}
            />
          </div>
        )}

        <div data-sheet-fade className="rounded-lg bg-card p-5 shadow-card ring-1 ring-paper/10 md:p-8">
          <Link
            href={`${menuPath(lang)}#${item.category.slug}`}
            className="-ml-1 inline-flex min-h-11 items-center gap-2 px-1 text-xs font-semibold uppercase tracking-[0.14em] text-brass-light hover:text-brass-light"
          >
            <span aria-hidden="true" className="h-px w-6 bg-brass/60" />
            {categoryName}
          </Link>
          <h1 className="font-display text-[2rem] font-medium leading-tight tracking-tight text-paper sm:text-4xl md:text-5xl">
            {name}
          </h1>
          <MenuItemBadges item={item} lang={lang} className="mt-3" />
          <p
            className={`mt-4 whitespace-nowrap font-display font-medium tabular-nums ${
              item.priceMax ? "text-[1.7rem] min-[380px]:text-3xl md:text-4xl" : "text-4xl"
            } ${item.isAvailable ? "text-brass-light" : "text-paper/75"}`}
          >
            {formatPrice(item.price, lang, item.priceMax)}
          </p>
          {description && (
            <p className="mt-4 whitespace-pre-line border-t border-paper/15 pt-4 text-[1.0625rem] leading-relaxed text-paper/75">
              {description}
            </p>
          )}
          {posts.length > 0 && (
            <div className="mt-5 border-t border-paper/15 pt-4">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-brass-light">{t.dishArticles}</h2>
              <ul className="mt-1 divide-y divide-paper/10">
                {posts.map((post) => (
                  <li key={post.slug}>
                    <Link
                      href={postPath(lang, post.slug)}
                      className="flex min-h-12 items-center justify-between gap-3 py-2.5 font-medium leading-snug text-paper hover:text-brass-light"
                    >
                      {pick(post.titleVi, post.titleEn, lang)}
                      <ArrowRightIcon width={18} height={18} className="shrink-0 text-brass-light" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {ordering.orderingEnabled && item.isAvailable && (
            <div className="mt-6">
              <AddToCartButton
                product={{ slug: item.slug, nameVi: item.nameVi, nameEn: item.nameEn, price: item.price }}
                lang={lang}
                size="full"
                optionGroups={item.category.optionGroups}
              />
            </div>
          )}
          {!item.isAvailable && (
            <p className="mt-6 rounded-sm bg-paper/10 px-4 py-3 text-sm text-paper/75">{t.soldOutNote}</p>
          )}
        </div>
      </article>

      {related.length > 0 && (
        // Ranh giới riêng: React ẩn khối Suspense quá nặng chờ JS – tách ra để phần chính của món hiện ngay.
        <Suspense fallback={null}>
          <RelatedDishes title={t.relatedDishes} items={related} lang={lang} inSheet={inSheet} />
        </Suspense>
      )}
    </>
  );
}

/** Món cùng loại: điện thoại vuốt ngang (hít từng thẻ), từ md lưới 3 cột. Khung ảnh cao cố định (thấp) để món chưa có ảnh không thành ô trống lớn. */
function RelatedDishes({
  title,
  items,
  lang,
  inSheet,
}: {
  title: string;
  items: PublicMenuItem[];
  lang: Lang;
  inSheet: boolean;
}) {
  return (
    <section data-sheet-fade className="mt-12 md:mt-16" aria-labelledby="related-dishes">
      <div className="mb-5 flex items-end gap-3">
        <h2 id="related-dishes" className="font-display text-2xl font-medium text-paper md:text-3xl">
          {title}
        </h2>
        <span aria-hidden="true" className="mb-2.5 h-px flex-1 bg-brass/40" />
      </div>
      <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-3 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
        {items.map((other) => {
          const otherName = pick(other.nameVi, other.nameEn, lang);
          return (
            <li
              key={other.id}
              className="relative w-[44%] shrink-0 snap-start overflow-hidden rounded-lg bg-card shadow-card ring-1 ring-paper/10 transition-[translate,scale,box-shadow] duration-200 has-[a:active]:scale-[0.97] sm:w-[32%] md:w-auto md:hover:-translate-y-0.5 md:hover:shadow-lift"
            >
              {other.image ? (
                <MenuImage
                  image={other.image}
                  fallbackAlt={otherName}
                  lang={lang}
                  sizes="(min-width: 768px) 360px, 45vw"
                  aspectClass="h-28 md:h-40"
                  className={other.isAvailable ? "" : "opacity-50 grayscale"}
                />
              ) : (
                <div aria-hidden="true" className="flex h-28 items-center justify-center bg-paper/10 md:h-40">
                  <StarAniseMotif className="w-10 text-brass/45" />
                </div>
              )}
              <div className="p-3 md:p-4">
                <h3 className="line-clamp-2 font-display text-lg font-medium leading-snug text-paper">
                  <Link
                    href={menuItemPath(lang, other.slug)}
                    replace={inSheet}
                    scroll={!inSheet}
                    className="after:absolute after:inset-0"
                  >
                    {otherName}
                    <LinkPendingHint />
                  </Link>
                </h3>
                <p className={`mt-1 font-semibold tabular-nums ${other.isAvailable ? "text-brass-light" : "text-paper/75"}`}>
                  {formatPrice(other.price, lang, other.priceMax)}
                </p>
                <MenuItemBadges item={other} lang={lang} className="mt-1.5" />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Link "← Quay lại thực đơn" dạng viên thuốc trên mặt bàn tối, phía trên tờ giấy (nằm ngoài Suspense, hiện ngay). */
export function BackToMenuLink({ lang }: { lang: Lang }) {
  return (
    <Link
      href={menuPath(lang)}
      className="mb-4 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-paper/25 bg-paper/5 px-4 text-sm font-medium text-paper/90 transition-colors hover:border-paper/50 hover:text-paper md:mb-6"
    >
      <span aria-hidden="true">←</span>
      {ui[lang].backToMenu}
    </Link>
  );
}

/** Khung chờ trong bảng trượt (mạng chậm): khối ảnh + khối chữ, cùng bố cục với chi tiết món. */
export function MenuItemSheetSkeleton({ lang }: { lang: Lang }) {
  return (
    <div role="status" aria-label={ui[lang].loading} className="animate-pulse md:grid md:grid-cols-2 md:gap-10 lg:gap-14">
      <div className="mb-5 aspect-[4/3] rounded-lg bg-paper/10 md:mb-0" />
      <div className="space-y-4 rounded-lg bg-card p-5 shadow-card ring-1 ring-paper/10 md:p-8">
        <div className="h-3 w-24 rounded bg-paper/10" />
        <div className="h-9 w-3/4 rounded bg-paper/10" />
        <div className="h-9 w-1/3 rounded bg-paper/10" />
        <div className="h-12 w-full rounded bg-paper/10" />
      </div>
    </div>
  );
}

/** Khung chờ khi đang đọc món. */
export function MenuItemDetailFallback({ lang }: { lang: Lang }) {
  return (
    <p role="status" className="py-12 text-center text-paper/75">
      {ui[lang].loading}
    </p>
  );
}

/** Nhãn "★ Nổi bật" / "Hết món"; không có nhãn nào thì không render. */
function MenuItemBadges({
  item,
  lang,
  className = "",
}: {
  item: Pick<PublicMenuItem, "isFeatured" | "isAvailable">;
  lang: Lang;
  className?: string;
}) {
  const t = ui[lang];
  if (!item.isFeatured && item.isAvailable) return null;

  return (
    <div className={`flex gap-2 ${className}`}>
      {item.isFeatured && (
        <span className="rounded-sm bg-brass/15 px-2 py-0.5 text-xs font-semibold text-brass-light">
          <span aria-hidden="true">★ </span>
          {t.featured}
        </span>
      )}
      {!item.isAvailable && (
        <span className="rounded-sm bg-paper/10 px-2 py-0.5 text-xs font-semibold text-paper/75">
          {t.soldOut}
        </span>
      )}
    </div>
  );
}

