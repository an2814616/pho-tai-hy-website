import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicMenuItem } from "@/server/dal/menu";
import { formatPrice, menuItemPath, menuPath, pick, ui, type Lang } from "@/lib/i18n";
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
  const item = await getPublicMenuItem(slug);
  if (!item) notFound();

  const t = ui[lang];
  const name = pick(item.nameVi, item.nameEn, lang);
  const description = pick(item.descriptionVi, item.descriptionEn, lang);
  const categoryName = pick(item.category.nameVi, item.category.nameEn, lang);

  return (
    <article className="md:grid md:grid-cols-2 md:gap-8">
      {/* Ảnh món làm ở bước Media; tạm dùng khung 4:3 để giữ bố cục. */}
      <div className="mb-6 flex aspect-[4/3] items-center justify-center rounded-xl bg-stone-100 text-stone-400 md:mb-0">
        {t.noImage}
      </div>
      <div>
        <Link
          href={`${menuPath(lang)}#${item.category.slug}`}
          className="mb-2 inline-block text-sm font-medium text-red-700 hover:underline"
        >
          {categoryName}
        </Link>
        <h1 className="mb-2 text-3xl font-bold tracking-tight text-stone-900">{name}</h1>
        <p className="mb-3 text-2xl font-semibold text-red-700">{formatPrice(item.price, lang)}</p>
        <MenuItemBadges item={item} lang={lang} className="mb-4" />
        {description && (
          <p className="whitespace-pre-line leading-relaxed text-stone-700">{description}</p>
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
      className="mb-6 inline-block text-sm font-medium text-stone-600 hover:text-stone-900"
    >
      <span aria-hidden="true">← </span>
      {ui[lang].backToMenu}
    </Link>
  );
}

/** Khung chờ khi đang đọc món. */
export function MenuItemDetailFallback({ lang }: { lang: Lang }) {
  return (
    <p role="status" className="py-12 text-center text-stone-500">
      {ui[lang].loading}
    </p>
  );
}
