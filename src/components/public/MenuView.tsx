import Link from "next/link";
import { resolveCategoryLayout } from "@/lib/menu-layout";
import { LinkPendingHint } from "./LinkPendingHint";
import { getPublicMenu, type PublicMenuCategory, type PublicMenuItem } from "@/server/dal/menu";
import { formatPrice, menuItemPath, pick, ui, type Lang } from "@/lib/i18n";
import { getOrderingSettings } from "@/server/dal/site";
import { MenuImage } from "./MenuImage";
import type { PublicOptionGroup } from "@/lib/menu-options";
import { AddToCartButton } from "./cart/AddToCartButton";
import { phoneDigits } from "@/lib/branch-links";
import { getMainBranch } from "@/server/dal/branch";
import { MenuCategoryNav } from "./MenuCategoryNav";
import { MenuSearch } from "./MenuSearch";
import { MenuShowcase, searchText } from "./MenuShowcase";

/**
 * Trang Thực đơn: một trang cuộn dài, mỗi danh mục một tờ thực đơn giấy xếp chồng trên mặt bàn
 * (`#slug` của từng tờ – link `/thuc-don#do-uong` cuộn thẳng tới). Thanh chip danh mục dính trên cùng, tự sáng
 * theo vị trí cuộn. Ô tìm món (`MenuSearch`) lọc ngay trên máy; Ctrl+F vẫn tìm được mọi món. Gọi trong `<Suspense>`.
 */
export async function MenuView({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const [categories, ordering, branch] = await Promise.all([getPublicMenu(), getOrderingSettings(), getMainBranch()]);
  const orderable = ordering.orderingEnabled;

  if (categories.length === 0) {
    return <p className="py-12 text-center text-paper/75">{t.emptyMenu}</p>;
  }

  return (
    <>
      <MenuSearch
        listId="menu-sheets"
        phone={branch ? phoneDigits(branch.phone) : null}
        labels={{
          label: t.menuSearchLabel,
          placeholder: t.menuSearchPlaceholder,
          clear: t.menuSearchClear,
          results: t.menuSearchResults,
          empty: t.menuSearchEmpty,
          askShop: t.menuSearchAsk,
        }}
      />
      <MenuCategoryNav
        label={t.menuCategories}
        categories={categories.map((category) => ({ slug: category.slug, name: pick(category.nameVi, category.nameEn, lang) }))}
      />
      <div id="menu-sheets" className="space-y-6 md:space-y-10">
        {categories.map((category, index) => (
          <section
            key={category.slug}
            id={category.slug}
            aria-labelledby={`${category.slug}-title`}
            data-category
            className="menu-sheet paper-sheet paper-grain relative rounded-lg bg-paper px-4 pb-5 pt-6 text-ink md:px-8 md:pb-8 md:pt-9"
          >
            <CategoryPage category={category} lang={lang} orderable={orderable} />
            {/* Số trang kiểu thực đơn in – giữ cảm giác "cuốn thực đơn" dù không còn lật. */}
            <p className="mt-6 text-center text-xs font-medium tabular-nums text-brass-ink md:mt-8">
              <span aria-hidden="true">— </span>
              {t.bookPage} {index + 1} / {categories.length}
              <span aria-hidden="true"> —</span>
            </p>
          </section>
        ))}
      </div>
    </>
  );
}

/** Nội dung một tờ = một danh mục: tiêu đề + danh sách món. Thẻ món hiện ngay (không hiệu ứng hiện dần khi cuộn). */
function CategoryPage({ category, lang, orderable }: { category: PublicMenuCategory; lang: Lang; orderable: boolean }) {
  return (
    <>
      <CategoryHeading
        id={`${category.slug}-title`}
        name={pick(category.nameVi, category.nameEn, lang)}
        count={category.items.length}
        lang={lang}
      />
      <CategoryItems category={category} lang={lang} orderable={orderable} />
    </>
  );
}

/** Món của một danh mục theo kiểu hiển thị (Trưng bày / thẻ / dòng – `resolveCategoryLayout`). */
function CategoryItems({ category, lang, orderable }: { category: PublicMenuCategory; lang: Lang; orderable: boolean }) {
  const layout = resolveCategoryLayout(category.layout, category.items);
  if (layout === "showcase") return <MenuShowcase category={category} lang={lang} orderable={orderable} />;
  if (layout === "tags") return <MenuPriceTags items={category.items} lang={lang} />;
  return layout === "cards" ? (
    // Điện thoại: 1 cột. Từ md: 2 cột xếp liền (như thực đơn in – hết cột trái sang cột phải) để thẻ có ảnh
    // không để lại khoảng trống bên cạnh thẻ không ảnh.
    <ul className="grid gap-3.5 md:block md:columns-2 md:gap-5 [&>li]:break-inside-avoid md:[&>li]:mb-5">
      {category.items.map((item) => (
        <MenuItemCard key={item.id} item={item} lang={lang} orderable={orderable} optionGroups={category.optionGroups} />
      ))}
    </ul>
  ) : (
    // Cả danh mục chưa có ảnh → thực đơn in (tên · đường chấm · giá) trong khung giấy viền đôi
    // (cùng kiểu khung "Món nên thử" ở trang chủ).
    <div className="rounded-lg bg-white/85 p-1.5 shadow-card ring-1 ring-line">
      <ul className="grid gap-x-16 gap-y-5 rounded-md border border-line px-4 py-5 md:grid-cols-2 md:gap-y-7 md:px-8 md:py-8">
        {category.items.map((item) => (
          <MenuItemRow key={item.id} item={item} lang={lang} orderable={orderable} optionGroups={category.optionGroups} />
        ))}
      </ul>
    </div>
  );
}

/** Tiêu đề danh mục: tên serif · đường kẻ đồng thau · số món. */
function CategoryHeading({ id, name, count, lang }: { id: string; name: string; count: number; lang: Lang }) {
  const t = ui[lang];
  return (
    <div className="mb-5 flex items-end gap-3">
      <h2 id={id} className="font-display text-[1.9rem] font-medium leading-tight text-ink md:text-4xl">{name}</h2>
      <span aria-hidden="true" className="mb-3 h-px min-w-6 flex-1 bg-brass/40" />
      <span className="mb-1.5 shrink-0 text-sm font-medium tabular-nums text-brass-ink">
        {count} {count === 1 ? t.dishOne : t.dishMany}
      </span>
    </div>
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
function CartControl({ item, lang, orderable, optionGroups, className }: ItemProps & { className?: string }) {
  if (!orderable || !item.isAvailable) return null;
  return (
    <AddToCartButton
      product={{ slug: item.slug, nameVi: item.nameVi, nameEn: item.nameEn, price: item.price }}
      lang={lang}
      size="icon"
      className={className}
      optionGroups={optionGroups}
    />
  );
}

type ItemProps = { item: PublicMenuItem; lang: Lang; orderable: boolean; optionGroups: PublicOptionGroup[] };

function MenuItemCard({ item, lang, orderable, optionGroups }: ItemProps) {
  const name = pick(item.nameVi, item.nameEn, lang);
  const description = pick(item.descriptionVi, item.descriptionEn, lang);

  return (
    // Thẻ nổi (nền trắng + bóng ấm). Chạm vào thẻ (link) → lún nhẹ; desktop rê chuột → nhấc lên.
    // Món nổi bật: vạch đồng thau bên trái.
    <li
      data-search={searchText(item)}
      className={`relative overflow-hidden rounded-lg bg-white shadow-card ring-1 ring-ink/5 transition-[translate,scale,box-shadow] duration-200 has-[a:active]:scale-[0.985] md:hover:-translate-y-0.5 md:hover:shadow-lift ${
        item.isFeatured ? "before:absolute before:inset-y-0 before:left-0 before:z-10 before:w-1 before:bg-brass" : ""
      }`}
    >
      {/* Điện thoại: [ảnh vuông | nội dung | "+"] trên một hàng. Từ md: ảnh 4:3 to phía trên như thẻ. */}
      <div className={item.image ? "flex items-start gap-3.5 p-3 md:block md:p-0" : ""}>
        {item.image && (
          // data-dish-photo: điểm xuất phát của ảnh "bay" khi mở bảng chi tiết (MenuItemSheet).
          <div
            data-dish-photo={item.slug}
            className="w-28 shrink-0 overflow-hidden rounded-md ring-1 ring-ink/5 md:w-auto md:rounded-none md:ring-0"
          >
            <MenuImage
              image={item.image}
              fallbackAlt={name}
              lang={lang}
              sizes="(min-width: 1024px) 480px, (min-width: 768px) 50vw, 112px"
              aspectClass="aspect-square md:aspect-[4/3]"
              className={item.isAvailable ? "" : "opacity-50 grayscale"}
            />
          </div>
        )}
      {/* Một hàng: [tên / giá / nhãn / mô tả] | nút "+" – món không ảnh chỉ cao ~72px. */}
      <div
        className={`flex min-w-0 flex-1 items-center gap-3 ${item.image ? "self-stretch md:p-5" : "px-4 py-3.5"}`}
      >
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-xl font-medium leading-snug text-ink">
            {/* Link phủ cả thẻ (after:inset-0) để bấm chỗ nào cũng mở chi tiết. */}
            <Link href={menuItemPath(lang, item.slug)} className="after:absolute after:inset-0">
              {name}
              <LinkPendingHint />
            </Link>
          </h3>
          <p className={`mt-1 text-[1.05rem] font-semibold tabular-nums ${priceColor(item)}`}>{formatPrice(item.price, lang)}</p>
          <MenuItemBadges item={item} lang={lang} className="mt-1.5" />
          {description && (
            <p className={`mt-1.5 text-sm leading-relaxed text-ink-soft ${item.image ? "line-clamp-2 md:line-clamp-3" : "line-clamp-2"}`}>
              {description}
            </p>
          )}
        </div>
        <CartControl item={item} lang={lang} orderable={orderable} optionGroups={optionGroups} className="shrink-0" />
      </div>
      </div>
    </li>
  );
}

function MenuItemRow({ item, lang, orderable, optionGroups }: ItemProps) {
  const name = pick(item.nameVi, item.nameEn, lang);
  const description = pick(item.descriptionVi, item.descriptionEn, lang);
  return (
    // Kiểu thực đơn in: [tên ···· giá / nhãn / mô tả] | nút "+" bên phải.
    <li data-search={searchText(item)} className="relative flex items-center gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-3">
          <h3 className="font-display text-xl font-medium text-ink md:text-2xl">
            <Link
              href={menuItemPath(lang, item.slug)}
              className="after:absolute after:inset-0 hover:underline hover:underline-offset-4"
            >
              {name}
              <LinkPendingHint />
            </Link>
          </h3>
          <span aria-hidden="true" className="mb-1.5 min-w-6 flex-1 border-b border-dotted border-ink/30" />
          <p className={`shrink-0 tabular-nums ${priceColor(item)}`}>{formatPrice(item.price, lang)}</p>
        </div>
        <MenuItemBadges item={item} lang={lang} className="mt-2" />
        {description && <p className="mt-1.5 text-ink-soft">{description}</p>}
      </div>
      <CartControl item={item} lang={lang} orderable={orderable} optionGroups={optionGroups} className="shrink-0" />
    </li>
  );
}

/**
 * Kiểu "Thẻ giá" (topping, món gọi thêm): lưới thẻ nhỏ tên + giá, không ảnh/mô tả. Tên bỏ chữ "Thêm" ở đầu/cuối
 * ("Thêm Tái" → "Tái", "Bánh Phở Thêm" → "Bánh Phở") vì đã có dấu "+" trước giá. Chạm thẻ → bảng chi tiết món
 * (có nút thêm vào giỏ khi đang nhận đơn).
 */
function MenuPriceTags({ items, lang }: { items: PublicMenuItem[]; lang: Lang }) {
  const t = ui[lang];
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => {
        const name = pick(item.nameVi, item.nameEn, lang);
        const short = lang === "vi" ? name.replace(/^Thêm\s+/u, "").replace(/\s+Thêm$/u, "") || name : name;
        return (
          <li
            key={item.id}
            data-search={searchText(item)}
            className="relative rounded-md bg-white shadow-card ring-1 ring-ink/5 transition-[translate,box-shadow,scale] duration-200 has-[a:active]:scale-[0.97] md:hover:-translate-y-0.5 md:hover:shadow-lift"
          >
            <Link
              href={menuItemPath(lang, item.slug)}
              aria-label={`${name} – ${formatPrice(item.price, lang)}`}
              className="flex min-h-12 items-baseline justify-between gap-2 px-3 py-2.5"
            >
              <span className={`min-w-0 font-medium [overflow-wrap:anywhere] ${item.isAvailable ? "text-ink" : "text-ink-soft line-through"}`}>
                {short}
              </span>
              <span className={`shrink-0 text-sm font-semibold tabular-nums ${item.isAvailable ? "text-brand" : "text-ink-soft"}`}>
                {item.isAvailable ? `+${formatPrice(item.price, lang)}` : t.soldOut}
              </span>
              <LinkPendingHint />
            </Link>
          </li>
        );
      })}
    </ul>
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
    <p role="status" className="py-12 text-center text-paper/75">
      {ui[lang].loading}
    </p>
  );
}
