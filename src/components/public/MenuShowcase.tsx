import Link from "next/link";
import { formatPrice, menuItemPath, pick, ui, type Lang } from "@/lib/i18n";
import { splitFeatured } from "@/lib/menu-layout";
import type { PublicOptionGroup } from "@/lib/menu-options";
import { fold } from "@/lib/fold";
import type { PublicMenuCategory, PublicMenuItem } from "@/server/dal/menu";
import { AddToCartButton } from "./cart/AddToCartButton";
import { LinkPendingHint } from "./LinkPendingHint";
import { DishPhoto } from "./DishPhoto";
import { MenuShowcaseList } from "./MenuShowcaseList";

/**
 * Danh mục kiểu "Trưng bày": tối đa 3 món ★ Nổi bật ảnh lớn ở trên (điện thoại: dải vuốt ngang; từ md: 3 cột),
 * phần còn lại là danh sách gọn tên · giá (`MenuShowcaseList`). Từ lg danh sách có bảng thông số bên cạnh;
 * dưới lg chạm món → bảng chi tiết trượt lên (intercepting route có sẵn). Mọi món vẫn là link thật (SEO, Ctrl+F).
 */
export function MenuShowcase({
  category,
  lang,
  orderable,
}: {
  category: PublicMenuCategory;
  lang: Lang;
  orderable: boolean;
}) {
  const t = ui[lang];
  const { featured, rest } = splitFeatured(category.items);
  const prices = category.items.map((item) => item.price);
  const range = { min: Math.min(...prices), max: Math.max(...prices) };
  const columns =
    featured.length === 1
      ? "md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
      : featured.length === 2
        ? "md:grid-cols-2"
        : "md:grid-cols-3";

  return (
    <>
      {featured.length > 0 && (
        // Ô tìm món ẩn hết món trong nhóm → ẩn luôn tiêu đề nhóm.
        <div className="[&:not(:has([data-search]:not([hidden])))]:hidden">
          <SubHeading>{t.featured}</SubHeading>
          <ul
            className={`-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 pt-1 [scrollbar-width:none] md:mx-0 md:grid md:gap-5 md:overflow-visible md:px-0 md:pb-1 [&::-webkit-scrollbar]:hidden ${columns}`}
          >
            {featured.map((item, index) => (
              <FeaturedCard
                key={item.id}
                item={item}
                lang={lang}
                orderable={orderable}
                optionGroups={category.optionGroups}
                priority={index === 0}
              />
            ))}
          </ul>
        </div>
      )}
      {rest.length > 0 && (
        <div className="[&:not(:has([data-search]:not([hidden])))]:hidden">
          {featured.length > 0 && (
            <SubHeading>
              {t.otherDishes} · {rest.length}
            </SubHeading>
          )}
          <MenuShowcaseList
            items={rest.map((item) => ({ ...item, search: searchText(item) }))}
            lang={lang}
            orderable={orderable}
            optionGroups={category.optionGroups}
            categoryName={pick(category.nameVi, category.nameEn, lang)}
            range={range}
          />
        </div>
      )}
    </>
  );
}

/** Tiêu đề nhóm nhỏ: chữ in hoa đồng thau + đường kẻ. */
function SubHeading({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-3 mt-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.12em] text-brass-ink after:h-px after:flex-1 after:bg-line">
      {children}
    </p>
  );
}

function FeaturedCard({
  item,
  lang,
  orderable,
  optionGroups,
  priority,
}: {
  item: PublicMenuItem;
  lang: Lang;
  orderable: boolean;
  optionGroups: PublicOptionGroup[];
  priority: boolean;
}) {
  const t = ui[lang];
  const name = pick(item.nameVi, item.nameEn, lang);
  const description = pick(item.descriptionVi, item.descriptionEn, lang);
  return (
    // Điện thoại: thẻ rộng 78% trong dải vuốt (thấy mép thẻ sau → biết vuốt được). Từ md: ô lưới, rê chuột nhấc lên.
    <li
      data-search={searchText(item)}
      className="group relative flex w-[78%] shrink-0 snap-start flex-col overflow-hidden rounded-lg bg-white shadow-card ring-1 ring-ink/5 transition-[translate,scale,box-shadow] duration-300 ease-out has-[a:active]:scale-[0.985] md:w-auto md:hover:-translate-y-1 md:hover:shadow-lift"
    >
      {/* data-dish-photo: điểm xuất phát của ảnh "bay" khi mở bảng chi tiết (MenuItemSheet). */}
      <div data-dish-photo={item.slug} className="overflow-hidden">
        <DishPhoto
          image={item.image}
          name={name}
          lang={lang}
          sizes="(min-width: 1024px) 380px, (min-width: 768px) 33vw, 78vw"
          priority={priority}
          className={`transition-[scale] duration-500 ease-out md:group-hover:scale-[1.04] ${item.isAvailable ? "" : "opacity-50 grayscale"}`}
        />
      </div>
      <span className="absolute left-2.5 top-2.5 rounded-full bg-ink/80 px-2.5 py-1 text-xs font-semibold text-brass-light backdrop-blur-sm">
        <span aria-hidden="true">★ </span>
        {t.featured}
      </span>
      <div className="flex flex-1 items-end gap-3 p-3.5 md:p-4">
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-[1.35rem] font-medium leading-snug text-ink">
            {/* Link phủ cả thẻ (after:inset-0) để bấm chỗ nào cũng mở chi tiết. */}
            <Link href={menuItemPath(lang, item.slug)} className="after:absolute after:inset-0">
              {name}
              <LinkPendingHint />
            </Link>
          </h3>
          <p className={`mt-0.5 font-semibold tabular-nums ${item.isAvailable ? "text-brand" : "text-ink-soft"}`}>
            {formatPrice(item.price, lang)}
            {!item.isAvailable && <span className="ml-2 text-sm font-medium">· {t.soldOut}</span>}
          </p>
          {description && <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-ink-soft">{description}</p>}
        </div>
        {orderable && item.isAvailable && (
          <AddToCartButton
            product={{ slug: item.slug, nameVi: item.nameVi, nameEn: item.nameEn, price: item.price }}
            lang={lang}
            size="icon"
            className="shrink-0"
            optionGroups={optionGroups}
          />
        )}
      </div>
    </li>
  );
}

/** Chuỗi để ô tìm món so khớp: tên VI + EN + mô tả, bỏ dấu (xem `MenuSearch`). */
export function searchText(item: PublicMenuItem): string {
  return fold([item.nameVi, item.nameEn, item.descriptionVi, item.descriptionEn].filter(Boolean).join(" "));
}
