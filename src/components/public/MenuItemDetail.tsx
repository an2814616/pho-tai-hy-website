import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicMenuItem } from "@/server/dal/menu";
import { formatPrice, menuItemPath, menuPath, pick, ui, type Lang } from "@/lib/i18n";
import { PHONE_FULL_WIDTH } from "@/lib/media";
import { getOrderingSettings } from "@/server/dal/site";
import { MenuImage } from "./MenuImage";
import { BowlMotif } from "./icons";
import { AddToCartButton } from "./cart/AddToCartButton";
import { MenuItemBadges } from "./MenuView";

/** Metadata dùng chung cho trang chi tiết món vi/en. */
export async function menuItemMetadata(slug: string, lang: Lang): Promise<Metadata> {
  const item = await getPublicMenuItem(slug);
  if (!item) return { robots: { index: false } };

  return {
    title: pick(item.nameVi, item.nameEn, lang),
    description: pick(item.descriptionVi, item.descriptionEn, lang) || undefined,
    alternates: {
      languages: { vi: menuItemPath("vi", item.slug), en: menuItemPath("en", item.slug) },
    },
  };
}

/** Nội dung trang chi tiết món. Gọi trong `<Suspense>`; món không hiển thị → 404. */
export async function MenuItemDetail({
  params,
  lang,
}: {
  params: Promise<{ slug: string }>;
  lang: Lang;
}) {
  const { slug } = await params;
  const [item, ordering] = await Promise.all([getPublicMenuItem(slug), getOrderingSettings()]);
  if (!item) notFound();

  const name = pick(item.nameVi, item.nameEn, lang);
  const description = pick(item.descriptionVi, item.descriptionEn, lang);
  const categoryName = pick(item.category.nameVi, item.category.nameEn, lang);

  return (
    <article className="md:grid md:grid-cols-2 md:items-start md:gap-10">
      {item.image ? (
        <MenuImage
          image={item.image}
          fallbackAlt={name}
          lang={lang}
          sizes={`(min-width: 768px) 480px, ${PHONE_FULL_WIDTH}`}
          priority
          className="mb-6 rounded-sm md:mb-0"
        />
      ) : (
        // Chưa có ảnh: khung thấp có hoạ tiết, không chiếm nửa màn hình điện thoại.
        <div className="mb-6 flex h-28 items-center justify-center gap-3 rounded-sm border border-line bg-paper-deep/60 md:mb-0 md:aspect-[4/3] md:h-auto md:flex-col">
          <BowlMotif className="w-14 text-brass md:w-28" />
          <span className="font-display text-base italic text-ink-soft">{ui[lang].noImage}</span>
        </div>
      )}
      <div>
        <Link
          href={`${menuPath(lang)}#${item.category.slug}`}
          className="inline-flex min-h-11 items-center text-xs font-semibold uppercase tracking-[0.14em] text-brass-ink hover:text-brand"
        >
          {categoryName}
        </Link>
        <h1 className="mb-3 font-display text-3xl font-medium leading-tight tracking-tight text-ink sm:text-4xl">
          {name}
        </h1>
        <MenuItemBadges item={item} lang={lang} className="mb-4" />
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-y border-line py-4">
          <p className="font-display text-3xl font-medium text-brand">{formatPrice(item.price, lang)}</p>
          {ordering.orderingEnabled && item.isAvailable && (
            <AddToCartButton
              product={{ slug: item.slug, nameVi: item.nameVi, nameEn: item.nameEn, price: item.price }}
              lang={lang}
              size="lg"
            />
          )}
        </div>
        {description && (
          <p className="mt-5 whitespace-pre-line text-[1.0625rem] leading-relaxed text-ink-soft">{description}</p>
        )}
      </div>
    </article>
  );
}

/** Link "← Quay lại thực đơn" (nằm ngoài Suspense, hiện ngay). */
export function BackToMenuLink({ lang }: { lang: Lang }) {
  return (
    <Link
      href={menuPath(lang)}
      className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-ink-soft hover:text-ink"
    >
      <span aria-hidden="true">← </span>
      {ui[lang].backToMenu}
    </Link>
  );
}

/** Khung chờ khi đang đọc món. */
export function MenuItemDetailFallback({ lang }: { lang: Lang }) {
  return (
    <p role="status" className="py-12 text-center text-ink-soft">
      {ui[lang].loading}
    </p>
  );
}
