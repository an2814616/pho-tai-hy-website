import Link from "next/link";
import { formatPrice, menuItemPath, pick, ui, type Lang } from "@/lib/i18n";
import { PHONE_FULL_WIDTH } from "@/lib/media";
import { splitEditorial } from "@/lib/menu-layout";
import type { PublicOptionGroup } from "@/lib/menu-options";
import { menuSearchText } from "@/lib/menu-search";
import type { PublicMenuCategory, PublicMenuItem } from "@/server/dal/menu";
import { AddToCartButton } from "./cart/AddToCartButton";
import { LinkPendingHint } from "./LinkPendingHint";
import { MenuImage } from "./MenuImage";

type DishProps = { item: PublicMenuItem; lang: Lang; orderable: boolean; optionGroups: PublicOptionGroup[] };

/**
 * Danh mục kiểu "Trưng bày" dựng như một chương tạp chí (component máy chủ, không JS riêng):
 * món chủ lực ảnh tràn mép giấy → các món có ảnh thành lưới → món chưa có ảnh thành bảng giá in (tên · giá · mô tả).
 * Mỗi món là `li[data-search]` + link thật: ô tìm món, bảng trượt và máy tìm kiếm đều dùng được.
 */
export function MenuChapter({
  category,
  lang,
  orderable,
}: {
  category: PublicMenuCategory;
  lang: Lang;
  orderable: boolean;
}) {
  const { lead, photos, list } = splitEditorial(category.items);
  const shared = { lang, orderable, optionGroups: category.optionGroups };
  // Máy tính: 4 món → 4 cột, còn lại tối đa 3 cột. Điện thoại 2 cột, món lẻ cuối cùng rộng cả hàng.
  const columns = photos.length === 1 ? "" : photos.length === 2 ? "" : photos.length % 4 === 0 ? "md:grid-cols-4" : "md:grid-cols-3";
  return (
    <>
      {lead && (
        <ul className="-mx-4 md:-mx-8">
          <LeadDish item={lead} {...shared} />
        </ul>
      )}
      {photos.length > 0 && (
        <ul
          className={`mt-4 grid grid-cols-2 gap-x-3 gap-y-5 md:mt-8 md:gap-x-6 md:gap-y-8 ${columns} max-md:[&>li:last-child:nth-child(odd)]:col-span-2 max-md:[&>li:last-child:nth-child(odd)_[data-dish-photo]]:aspect-[16/10]`}
        >
          {photos.map((item) => (
            <PhotoDish key={item.id} item={item} {...shared} />
          ))}
        </ul>
      )}
      {list.length > 0 && (
        <ul
          className={`md:columns-2 md:gap-14 ${lead ? "mt-6 border-t-2 border-ink pt-1 md:mt-10 md:pt-3" : "border-t-2 border-ink pt-1 md:pt-3"}`}
        >
          {list.map((item) => (
            <ListedDish key={item.id} item={item} {...shared} />
          ))}
        </ul>
      )}
    </>
  );
}

function CartControl({ item, lang, orderable, optionGroups }: DishProps) {
  if (!orderable || !item.isAvailable) return null;
  return (
    <AddToCartButton
      product={{ slug: item.slug, nameVi: item.nameVi, nameEn: item.nameEn, price: item.price }}
      lang={lang}
      size="icon"
      className="shrink-0"
      optionGroups={optionGroups}
    />
  );
}

/** Món chủ lực: điện thoại ảnh đứng, tên + giá trên lớp phủ tối; từ md ảnh bên trái, chữ trên nền mực bên phải. */
function LeadDish(props: DishProps) {
  const { item, lang } = props;
  const t = ui[lang];
  const name = pick(item.nameVi, item.nameEn, lang);
  const description = pick(item.descriptionVi, item.descriptionEn, lang);
  return (
    <li
      data-search={menuSearchText(item)}
      className="group relative overflow-clip bg-ink text-paper md:grid md:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]"
    >
      {/* data-dish-photo: điểm xuất phát của ảnh "bay" khi mở bảng chi tiết (MenuItemSheet). */}
      <div data-dish-photo={item.slug} className="aspect-[4/5] overflow-hidden md:aspect-[4/3]">
        <MenuImage
          image={item.image}
          fallbackAlt={name}
          lang={lang}
          sizes={`(min-width: 768px) 660px, ${PHONE_FULL_WIDTH}`}
          aspectClass="h-full"
          className={`chapter-photo ${item.isAvailable ? "" : "opacity-50 grayscale"}`}
        />
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-end gap-4 bg-[linear-gradient(to_bottom,transparent,rgb(29_25_22/0.82)_38%,rgb(29_25_22/0.96))] px-4 pb-6 pt-24 md:static md:flex-col md:items-start md:justify-center md:bg-none md:px-10 md:py-10">
        <div className="min-w-0 flex-1 md:flex-none">
          {item.isFeatured && (
            <p className="mb-1.5 text-sm font-semibold text-brass-light">
              <span aria-hidden="true">★ </span>
              {t.featured}
            </p>
          )}
          <h3 className="font-display text-[2.4rem] font-medium leading-[1.02] tracking-tight text-balance md:text-5xl lg:text-6xl">
            <Link
              href={menuItemPath(lang, item.slug)}
              className="underline-offset-8 after:absolute after:inset-0 focus-visible:outline-offset-4 md:group-hover:underline md:group-hover:decoration-1"
            >
              {name}
              <LinkPendingHint />
            </Link>
          </h3>
          <p className="mt-2 font-display text-2xl tabular-nums text-brass-light md:mt-4 md:text-3xl">
            {formatPrice(item.price, lang)}
            {!item.isAvailable && <span className="ml-2 font-sans text-sm font-semibold">· {t.soldOut}</span>}
          </p>
          {description && <p className="mt-2 line-clamp-3 max-w-md leading-relaxed text-paper/90 md:mt-4">{description}</p>}
        </div>
        <CartControl {...props} />
      </div>
    </li>
  );
}

/** Món có ảnh: ảnh vuông, tên và giá ngay dưới ảnh trên nền giấy (không khung thẻ). Máy tính: cột chẵn thấp hơn một nhịp. */
function PhotoDish(props: DishProps) {
  const { item, lang } = props;
  const t = ui[lang];
  const name = pick(item.nameVi, item.nameEn, lang);
  const description = pick(item.descriptionVi, item.descriptionEn, lang);
  return (
    <li data-search={menuSearchText(item)} className="group relative md:even:pt-10">
      <div data-dish-photo={item.slug} className="aspect-square overflow-hidden bg-ink">
        <MenuImage
          image={item.image}
          fallbackAlt={name}
          lang={lang}
          sizes="(min-width: 768px) 350px, 45vw"
          aspectClass="h-full"
          className={`transition-[scale] duration-700 ease-out motion-reduce:transition-none md:group-hover:scale-[1.04] ${
            item.isAvailable ? "" : "opacity-50 grayscale"
          }`}
        />
      </div>
      <div className="mt-2.5 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-[1.3rem] font-medium leading-tight text-ink md:text-2xl">
            <Link href={menuItemPath(lang, item.slug)} className="after:absolute after:inset-0">
              {name}
              <LinkPendingHint />
            </Link>
          </h3>
          <p className={`mt-0.5 font-semibold tabular-nums ${item.isAvailable ? "text-brand" : "text-ink-soft"}`}>
            {formatPrice(item.price, lang)}
            {!item.isAvailable && <span className="ml-2 text-sm">· {t.soldOut}</span>}
          </p>
          {description && <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-ink-soft">{description}</p>}
        </div>
        <CartControl {...props} />
      </div>
    </li>
  );
}

/** Món chưa có ảnh: dòng bảng giá in "tên ···· giá", mô tả nằm ngay dưới tên. */
function ListedDish(props: DishProps) {
  const { item, lang } = props;
  const t = ui[lang];
  const description = pick(item.descriptionVi, item.descriptionEn, lang);
  return (
    <li
      data-search={menuSearchText(item)}
      className="relative flex break-inside-avoid items-center gap-2 border-b border-ink/12 py-3 transition-colors hover:bg-paper-deep/60"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2.5">
          <h3 className="min-w-0 font-display text-[1.25rem] leading-snug text-ink">
            <Link href={menuItemPath(lang, item.slug)} className="after:absolute after:inset-0">
              {item.isFeatured && (
                <span aria-label={t.featured} role="img" className="mr-1.5 text-base text-brass-ink">
                  ★
                </span>
              )}
              {pick(item.nameVi, item.nameEn, lang)}
              <LinkPendingHint />
            </Link>
          </h3>
          <span aria-hidden="true" className="min-w-4 flex-1 -translate-y-1 border-b border-dotted border-ink/30" />
          <p className={`shrink-0 font-semibold tabular-nums ${item.isAvailable ? "text-brand" : "text-ink-soft"}`}>
            {formatPrice(item.price, lang)}
          </p>
        </div>
        {!item.isAvailable && <p className="text-sm font-semibold text-ink-soft">{t.soldOut}</p>}
        {description && <p className="mt-0.5 max-w-prose text-sm leading-relaxed text-ink-soft">{description}</p>}
      </div>
      <CartControl {...props} />
    </li>
  );
}
