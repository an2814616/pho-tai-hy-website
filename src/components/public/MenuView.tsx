import Link from "next/link";
import { getPublicMenu, type PublicMenuItem } from "@/server/dal/menu";
import { formatPrice, menuItemPath, pick, ui, type Lang } from "@/lib/i18n";
import { getOrderingSettings } from "@/server/dal/site";
import { MenuImage } from "./MenuImage";
import { AddToCartButton } from "./cart/AddToCartButton";

/** Trang thực đơn: tab danh mục (neo #slug) + danh sách món. Gọi trong `<Suspense>`. */
export async function MenuView({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const [categories, ordering] = await Promise.all([getPublicMenu(), getOrderingSettings()]);
  const orderable = ordering.orderingEnabled;

  if (categories.length === 0) {
    return <p className="py-12 text-center text-ink-soft">{t.emptyMenu}</p>;
  }

  return (
    <>
      <nav
        aria-label={t.menuCategories}
        className="below-header sticky top-16 z-20 -mx-4 mb-6 border-b border-line bg-paper/95 px-4 backdrop-blur"
      >
        <ul className="flex gap-2 overflow-x-auto py-2">
          {categories.map((category) => (
            <li key={category.id} className="shrink-0">
              <a
                href={`#${category.slug}`}
                className="flex min-h-11 items-center rounded-sm border border-line px-4 text-sm font-medium text-ink-soft hover:border-ink hover:text-ink"
              >
                {pick(category.nameVi, category.nameEn, lang)}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {categories.map((category) => (
        <section key={category.id} id={category.slug} className="anchor-below-header mb-10 scroll-mt-36">
          <h2 className="mb-5 border-b border-line pb-3 font-display text-3xl font-medium text-ink">
            {pick(category.nameVi, category.nameEn, lang)}
          </h2>
          {category.items.some((item) => item.image) ? (
            // Điện thoại: 1 cột. Từ md: 2 cột xếp liền (như thực đơn in – hết cột trái sang cột phải) để thẻ có ảnh
            // không để lại khoảng trống bên cạnh thẻ không ảnh.
            <ul className="grid gap-3 md:block md:columns-2 md:gap-4 [&>li]:break-inside-avoid md:[&>li]:mb-4">
              {category.items.map((item) => (
                <MenuItemCard key={item.id} item={item} lang={lang} orderable={orderable} />
              ))}
            </ul>
          ) : (
            // Cả danh mục chưa có ảnh → trình bày như thực đơn in (tên · đường chấm · giá).
            <ul className="grid gap-x-16 gap-y-5 md:grid-cols-2 md:gap-y-7">
              {category.items.map((item) => (
                <MenuItemRow key={item.id} item={item} lang={lang} orderable={orderable} />
              ))}
            </ul>
          )}
        </section>
      ))}
    </>
  );
}

/**
 * Món hết: không làm mờ cả món (chữ/giá sẽ tụt dưới AA 4.5:1) – chỉ ảnh mờ + xám,
 * giá chuyển màu chữ phụ, nhãn "Hết món" báo trạng thái.
 */
function priceColor(item: Pick<PublicMenuItem, "isAvailable">) {
  return item.isAvailable ? "text-brand" : "text-ink-soft";
}

/** Nút "+" thêm vào giỏ (đã có → bộ − n +) – chỉ khi đang nhận đơn và món còn. Nằm bên phải hàng món. */
function CartControl({ item, lang, orderable, className }: ItemProps & { className?: string }) {
  if (!orderable || !item.isAvailable) return null;
  return (
    <AddToCartButton
      product={{ slug: item.slug, nameVi: item.nameVi, nameEn: item.nameEn, price: item.price }}
      lang={lang}
      size="icon"
      className={className}
    />
  );
}

type ItemProps = { item: PublicMenuItem; lang: Lang; orderable: boolean };

function MenuItemCard({ item, lang, orderable }: ItemProps) {
  const name = pick(item.nameVi, item.nameEn, lang);
  const description = pick(item.descriptionVi, item.descriptionEn, lang);

  return (
    <li
      className="relative overflow-hidden rounded-sm border border-line bg-white/70 transition-colors hover:border-ink/40"
    >
      {/* Điện thoại: [ảnh nhỏ vuông | nội dung | "+"] trên một hàng. Từ md: ảnh 4:3 to phía trên như thẻ. */}
      <div className={item.image ? "flex items-start gap-3 p-3 md:block md:p-0" : ""}>
        {item.image && (
          <div className="w-24 shrink-0 overflow-hidden rounded-sm md:w-auto md:rounded-none">
            <MenuImage
              image={item.image}
              fallbackAlt={name}
              lang={lang}
              sizes="(min-width: 1024px) 480px, (min-width: 768px) 50vw, 96px"
              aspectClass="aspect-square md:aspect-[4/3]"
              className={item.isAvailable ? "" : "opacity-50 grayscale"}
            />
          </div>
        )}
      {/* Một hàng: [tên / giá / nhãn / mô tả] | nút "+" – món không ảnh chỉ cao ~72px. */}
      <div
        className={`flex min-w-0 flex-1 items-center gap-3 ${item.image ? "self-stretch md:p-4" : "px-4 py-3"}`}
      >
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-xl font-medium leading-snug text-ink">
            {/* Link phủ cả thẻ (after:inset-0) để bấm chỗ nào cũng mở chi tiết. */}
            <Link href={menuItemPath(lang, item.slug)} className="after:absolute after:inset-0">
              {name}
            </Link>
          </h3>
          <p className={`mt-0.5 font-semibold tabular-nums ${priceColor(item)}`}>{formatPrice(item.price, lang)}</p>
          <MenuItemBadges item={item} lang={lang} className="mt-1.5" />
          {description && (
            <p className={`mt-1.5 text-sm leading-relaxed text-ink-soft ${item.image ? "line-clamp-2 md:line-clamp-3" : "line-clamp-2"}`}>
              {description}
            </p>
          )}
        </div>
        <CartControl item={item} lang={lang} orderable={orderable} className="shrink-0" />
      </div>
      </div>
    </li>
  );
}

function MenuItemRow({ item, lang, orderable }: ItemProps) {
  const name = pick(item.nameVi, item.nameEn, lang);
  const description = pick(item.descriptionVi, item.descriptionEn, lang);
  return (
    // Kiểu thực đơn in: [tên ···· giá / nhãn / mô tả] | nút "+" bên phải.
    <li className="relative flex items-center gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-3">
          <h3 className="font-display text-xl font-medium text-ink md:text-2xl">
            <Link
              href={menuItemPath(lang, item.slug)}
              className="after:absolute after:inset-0 hover:underline hover:underline-offset-4"
            >
              {name}
            </Link>
          </h3>
          <span aria-hidden="true" className="mb-1.5 min-w-6 flex-1 border-b border-dotted border-ink/30" />
          <p className={`shrink-0 tabular-nums ${priceColor(item)}`}>{formatPrice(item.price, lang)}</p>
        </div>
        <MenuItemBadges item={item} lang={lang} className="mt-2" />
        {description && <p className="mt-1.5 text-ink-soft">{description}</p>}
      </div>
      <CartControl item={item} lang={lang} orderable={orderable} className="shrink-0" />
    </li>
  );
}

/** Nhãn "★ Nổi bật" / "Hết món"; không có nhãn nào thì không render. */
export function MenuItemBadges({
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
        <span className="rounded-sm bg-brass/15 px-2 py-0.5 text-xs font-semibold text-brass-ink">
          <span aria-hidden="true">★ </span>
          {t.featured}
        </span>
      )}
      {!item.isAvailable && (
        <span className="rounded-sm bg-ink/10 px-2 py-0.5 text-xs font-semibold text-ink-soft">
          {t.soldOut}
        </span>
      )}
    </div>
  );
}

/** Khung chờ khi đang đọc thực đơn. */
export function MenuViewFallback({ lang }: { lang: Lang }) {
  return (
    <p role="status" className="py-12 text-center text-ink-soft">
      {ui[lang].loading}
    </p>
  );
}
