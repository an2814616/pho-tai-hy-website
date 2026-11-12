import { getPublicMenu, type PublicMenuItem } from "@/server/dal/menu";
import { formatPrice, pick, ui, type Lang } from "@/lib/i18n";

/** Trang thực đơn: tab danh mục (neo #slug) + danh sách món. Gọi trong `<Suspense>`. */
export async function MenuView({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const categories = await getPublicMenu();

  if (categories.length === 0) {
    return <p className="py-12 text-center text-stone-500">{t.emptyMenu}</p>;
  }

  return (
    <>
      <nav
        aria-label={t.menuCategories}
        className="sticky top-14 z-20 -mx-4 mb-6 border-b border-stone-200 bg-background/95 px-4 backdrop-blur"
      >
        <ul className="flex gap-2 overflow-x-auto py-2">
          {categories.map((category) => (
            <li key={category.id} className="shrink-0">
              <a
                href={`#${category.slug}`}
                className="block rounded-full bg-stone-100 px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-200"
              >
                {pick(category.nameVi, category.nameEn, lang)}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {categories.map((category) => (
        <section key={category.id} id={category.slug} className="mb-10 scroll-mt-32">
          <h2 className="mb-4 text-2xl font-bold text-stone-900">
            {pick(category.nameVi, category.nameEn, lang)}
          </h2>
          <ul className="grid gap-4 md:grid-cols-2">
            {category.items.map((item) => (
              <MenuItemCard key={item.id} item={item} lang={lang} />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function MenuItemCard({ item, lang }: { item: PublicMenuItem; lang: Lang }) {
  const t = ui[lang];
  const name = pick(item.nameVi, item.nameEn, lang);
  const description = pick(item.descriptionVi, item.descriptionEn, lang);

  return (
    <li
      className={`overflow-hidden rounded-xl border border-stone-200 bg-white ${
        item.isAvailable ? "" : "opacity-60"
      }`}
    >
      {/* Ảnh món làm ở bước Media; tạm dùng khung 4:3 để giữ bố cục. */}
      <div className="flex aspect-[4/3] items-center justify-center bg-stone-100 text-sm text-stone-400">
        {t.noImage}
      </div>
      <div className="p-4">
        <div className="mb-1 flex items-start justify-between gap-3">
          <h3 className="text-lg font-semibold text-stone-900">{name}</h3>
          <p className="shrink-0 font-semibold text-red-700">{formatPrice(item.price, lang)}</p>
        </div>
        {(item.isFeatured || !item.isAvailable) && (
          <div className="mb-2 flex gap-2">
            {item.isFeatured && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                <span aria-hidden="true">★ </span>
                {t.featured}
              </span>
            )}
            {!item.isAvailable && (
              <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs font-semibold text-stone-700">
                {t.soldOut}
              </span>
            )}
          </div>
        )}
        {description && <p className="text-sm leading-relaxed text-stone-600">{description}</p>}
      </div>
    </li>
  );
}

/** Khung chờ khi đang đọc thực đơn. */
export function MenuViewFallback({ lang }: { lang: Lang }) {
  return (
    <p role="status" className="py-12 text-center text-stone-500">
      {ui[lang].loading}
    </p>
  );
}
