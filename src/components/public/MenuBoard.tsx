import Link from "next/link";
import { BrandMark } from "./BrandMark";
import { connection } from "next/server";
import { Suspense } from "react";
import { directionsUrl, formatPhone, phoneDigits, zaloUrl } from "@/lib/branch-links";
import { describeNextChange, nextChange } from "@/lib/hours";
import { formatPrice, menuItemPath, pick, ui, type Lang } from "@/lib/i18n";
import { boardPrice, menuBoxes, type BoardBox } from "@/lib/menu-layout";
import { SEED_ADDRESS, SEED_PHONE } from "@/lib/placeholders";
import { getMainBranch } from "@/server/dal/branch";
import { getPublicMenu, type PublicMenuCategory, type PublicMenuItem } from "@/server/dal/menu";
import { LinkPendingHint } from "./LinkPendingHint";
import { MenuImage } from "./MenuImage";
import { BowlMotif } from "./icons";
import { mediaDefaultSrc, mediaSrcSet } from "@/lib/media";

/**
 * Trang Thực đơn: một tờ menu theo đúng tờ menu in của quán – giấy kem, tiêu đề đỏ chen giữa viền đỏ bo góc, dòng
 * "tên ······ giá" kèm mô tả in nghiêng, món thêm nền be với nhãn giá vàng. Thanh tab dính (link neo, không JS) nhảy tới
 * từng khung; trạng thái mở cửa là phần duy nhất trong Suspense. Không đặt món, không ô tìm, không hiệu ứng.
 * Mọi món là chữ thật + link tới trang món. Dữ liệu có cache và KHÔNG bọc `<Suspense>`: khối lớn trong Suspense bị React
 * để ẩn chờ JS → tắt JS không thấy món nào.
 */
export async function MenuBoard({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const [categories, branch] = await Promise.all([getPublicMenu(), getMainBranch()]);
  const boxes = menuBoxes(categories);

  return (
    <div className="paper-sheet mx-auto max-w-5xl rounded-lg bg-[#fbf6ec] px-3 pb-8 pt-6 text-ink sm:px-6 md:px-10 md:pb-12 md:pt-10">
      <header>
        {/* Biển hiệu đỏ như đầu trang (không lặp logo nồi + chữ to như bản cũ). */}
        <div className="min-w-0">
          <h1>
            <BrandMark name={t.siteName} size="lg" />{" "}
            <span className="mt-3 block text-[0.95rem] font-semibold uppercase tracking-[0.16em] text-ink md:text-lg">
              {t.menuTitle}
            </span>
          </h1>
          <p className="mt-1.5 font-display text-[1.05rem] italic leading-snug text-ink-soft md:text-xl">{t.brothStory}</p>
        </div>
      </header>
      {branch && (
        <div className="mt-4 flex flex-col gap-x-8 gap-y-0.5 border-y border-brass/60 py-2.5 text-sm font-medium sm:flex-row sm:flex-wrap sm:justify-between md:mt-6">
          <Suspense fallback={<span aria-hidden="true" className="h-5" />}>
            <BoardStatus lang={lang} />
          </Suspense>
          {branch.address !== SEED_ADDRESS && (
            <span>
              {t.address}: {branch.address}
            </span>
          )}
          {branch.phone !== SEED_PHONE && (
            <span className="shrink-0 tabular-nums">
              {t.phone}: {formatPhone(branch.phone)}
            </span>
          )}
        </div>
      )}

      {boxes.length > 1 && <SectionTabs boxes={boxes} lang={lang} />}
      {boxes.length === 0 && <p className="py-12 text-center text-ink-soft">{t.emptyMenu}</p>}
      <div className="mt-9 space-y-9 md:mt-11 md:space-y-11">
        {boxes.map((box) => (
          <Box key={(box.categories[0] ?? box.extras[0]).id} box={box} lang={lang} />
        ))}
      </div>

      {branch && (
        <p className="mt-9 grid grid-cols-3 gap-2 border-t border-brass/60 pt-5 sm:gap-4 md:mx-auto md:max-w-2xl">
          <a
            href={directionsUrl(branch)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${contactButton} bg-brand text-paper hover:bg-brand-dark`}
          >
            {t.directions}
          </a>
          <a href={`tel:${phoneDigits(branch.phone)}`} className={`${contactButton} ${contactOutline}`}>
            {t.call}
          </a>
          <a
            href={zaloUrl(branch.zaloPhone ?? branch.phone)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${contactButton} ${contactOutline}`}
          >
            {t.zalo}
          </a>
        </p>
      )}
    </div>
  );
}

/** Số danh mục nằm cạnh ảnh trên máy tính (vd. Phở nhỏ + Phở 1 món cao xấp xỉ ảnh). */
const BESIDE_PHOTO = 2;
const contactButton = "flex min-h-12 items-center justify-center rounded-lg px-2 text-center font-semibold";
const contactOutline = "border-2 border-brand text-brand hover:bg-brand hover:text-paper";
/** Neo của khung Phở bò (các danh mục bên trong giữ neo riêng theo slug). */
const PHO_ANCHOR = "pho-bo";
const boxTitle = "text-[1.7rem] font-bold uppercase leading-none tracking-tight text-brand md:text-4xl";

/** Một khung viền đỏ bo góc; tiêu đề chen giữa viền trên. Khung Phở có một ảnh tô phở và nhiều danh mục nhỏ. */
function Box({ box, lang }: { box: BoardBox<PublicMenuCategory>; lang: Lang }) {
  const t = ui[lang];
  const isPho = box.kind === "pho";
  const [first] = box.categories;
  const photo = isPho ? boxPhoto(box.categories) : null;
  const renderCategory = (category: PublicMenuCategory) =>
    isPho ? (
      <section key={category.id} id={category.slug} className="menu-anchor">
        {/* Danh mục một món trùng tên (Phở nhỏ) → không lặp lại tên. */}
        <h3 className={isSingle(category) ? "sr-only" : "mb-1 text-lg font-bold text-ink"}>
          {pick(category.nameVi, category.nameEn, lang)}
        </h3>
        <Rows items={category.items} lang={lang} />
      </section>
    ) : (
      <Rows key={category.id} items={category.items} lang={lang} />
    );
  return (
    <section
      id={isPho ? PHO_ANCHOR : undefined}
      className="menu-anchor relative rounded-2xl border border-brand/50 px-3 pb-4 pt-8 sm:px-6 md:px-8 md:pb-7 md:pt-11">
      {first && (
        <h2
          id={isPho ? undefined : first.slug}
          className={`menu-anchor absolute left-1/2 top-0 w-max max-w-[85%] -translate-x-1/2 -translate-y-1/2 bg-[#fbf6ec] px-4 text-center ${boxTitle}`}
        >
          {isPho ? t.phoBox : pick(first.nameVi, first.nameEn, lang)}
        </h2>
      )}
      <div className={photo ? "md:grid md:grid-cols-[15rem_minmax(0,1fr)] md:gap-9 lg:grid-cols-[18rem_minmax(0,1fr)]" : ""}>
        {photo && <Photo item={photo} lang={lang} />}
        <div className="space-y-5">{box.categories.slice(0, BESIDE_PHOTO).map(renderCategory)}</div>
      </div>
      {/* Danh mục sau nằm dưới ảnh, rộng cả khung – cột ảnh không để trống một khoảng dài. */}
      {box.categories.length > BESIDE_PHOTO && (
        <div className="mt-5 space-y-5">{box.categories.slice(BESIDE_PHOTO).map(renderCategory)}</div>
      )}
      {box.extras.map((category) => (
        <section key={category.id} id={category.slug} className="menu-anchor relative mt-9 rounded-lg bg-[#f5e3c8] px-3 pb-3 pt-7 sm:px-5">
          <h3 className="absolute inset-x-0 top-0 -translate-y-1/2 text-center text-xl font-bold uppercase leading-none text-brand md:text-2xl">
            {pick(category.nameVi, category.nameEn, lang)}
          </h3>
          <ul className="grid gap-x-8 min-[430px]:grid-cols-2 lg:grid-cols-3">
            {category.items.map((item) => (
              <li key={item.id} data-dish={item.slug} className="relative">
                <Link href={menuItemPath(lang, item.slug)} className="flex min-h-11 items-center justify-between gap-3 hover:text-brand">
                  <span className="min-w-0 font-medium">
                    {extraName(item, lang)}
                    <SoldOut item={item} lang={lang} />
                    <LinkPendingHint />
                  </span>
                  <data
                    value={item.price}
                    title={formatPrice(item.price, lang, item.priceMax)}
                    className="shrink-0 rounded-sm bg-[#8a5f1f] px-2 py-0.5 text-sm font-bold tabular-nums text-white"
                  >
                    +{boardPrice(item.price, item.priceMax)}
                  </data>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}

const isSingle = (category: PublicMenuCategory) =>
  category.items.length === 1 && category.items[0].nameVi === category.nameVi;

/**
 * Dòng kiểu menu nhà hàng: [ảnh nhỏ] "Tên món ········ 55K" – tên + giá cho gọn (yêu cầu chủ quán 05/12/2026), ảnh vuông
 * nhỏ để khách nhìn là chọn được (07/12/2026). Mô tả món xem ở trang chi tiết và vẫn có trong JSON-LD `Menu`.
 * Từ 5 món trở lên, máy tính xếp 2 cột đọc từ trên xuống.
 */
/** Ảnh vuông 56px (tải khi cuộn tới); chưa có ảnh → ô nền giấy có tô phở mờ cho thẳng hàng. Tên món đứng cạnh nên ảnh để alt rỗng. */
function RowThumb({ item }: { item: PublicMenuItem }) {
  const box = "size-14 shrink-0 rounded-md ring-1 ring-ink/10";
  if (!item.image) {
    return (
      <span aria-hidden="true" className={`${box} flex items-center justify-center bg-paper-deep`}>
        <BowlMotif className="w-9 text-ink/25" />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- ảnh đã nén sẵn nhiều cỡ bằng sharp, phục vụ qua /media
    <img
      src={mediaDefaultSrc(item.image)}
      srcSet={mediaSrcSet(item.image)}
      sizes="56px"
      alt=""
      width={item.image.width}
      height={item.image.height}
      loading="lazy"
      decoding="async"
      className={`${box} bg-paper-deep object-cover transition-transform group-hover:scale-[1.04]`}
    />
  );
}

function Rows({ items, lang }: { items: PublicMenuItem[]; lang: Lang }) {
  return (
    <ul className={items.length >= 5 ? "md:columns-2 md:gap-10" : ""}>
      {items.map((item) => {
        return (
          <li key={item.id} data-dish={item.slug} className="relative break-inside-avoid">
            <Link href={menuItemPath(lang, item.slug)} className="group flex min-h-11 items-center gap-3 py-1.5">
              <RowThumb item={item} />
              <span className="flex min-w-0 flex-1 items-baseline gap-2">
                <span className="min-w-0 text-[1.05rem] font-semibold group-hover:text-brand">
                  {pick(item.nameVi, item.nameEn, lang)}
                  <HouseSpecial item={item} lang={lang} />
                  <SoldOut item={item} lang={lang} />
                  <LinkPendingHint />
                </span>
                <span aria-hidden="true" className="min-w-6 flex-1 translate-y-[-0.3em] border-b-2 border-dotted border-ink/30" />
                <data value={item.price} title={formatPrice(item.price, lang, item.priceMax)} className="shrink-0 font-bold tabular-nums">
                  {boardPrice(item.price, item.priceMax)}
                </data>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Món ★ trong CMS → nhãn nhỏ "Món của quán". */
function HouseSpecial({ item, lang }: { item: PublicMenuItem; lang: Lang }) {
  if (!item.isFeatured) return null;
  return (
    <span className="ml-2 inline-block whitespace-nowrap rounded-sm border border-brand/60 px-1.5 align-[0.15em] text-[0.68rem] font-semibold uppercase leading-[1.3rem] tracking-wide text-brand">
      {ui[lang].houseSpecial}
    </span>
  );
}

function SoldOut({ item, lang }: { item: PublicMenuItem; lang: Lang }) {
  if (item.isAvailable) return null;
  return <span className="ml-2 text-sm font-semibold normal-case text-ink-soft">· {ui[lang].soldOut}</span>;
}

/** "Thêm Tái" → "Tái": đã có dấu "+" trước giá nên bỏ chữ "Thêm" ở đầu / cuối tên. */
function extraName(item: PublicMenuItem, lang: Lang): string {
  const name = pick(item.nameVi, item.nameEn, lang);
  return lang === "vi" ? name.replace(/^Thêm\s+/u, "").replace(/\s+Thêm$/u, "") || name : name;
}

/** Ảnh của khung: món còn bán có ảnh ngang (chụp từ trên xuống, cắt tròn vừa tô), ưu tiên món ★ giá cao nhất (món đặc trưng). */
function boxPhoto(categories: PublicMenuCategory[]): PublicMenuItem | null {
  const items = categories
    .flatMap((category) => category.items)
    .filter((item) => item.isAvailable && item.image && item.image.width > item.image.height);
  items.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.price - a.price);
  return items[0] ?? null;
}

/** Tô phở cắt tròn + tên món + huy hiệu giá tròn đỏ. */
function Photo({ item, lang }: { item: PublicMenuItem; lang: Lang }) {
  const name = pick(item.nameVi, item.nameEn, lang);
  return (
    <figure className="mx-auto mb-6 w-60 md:mb-0 md:w-full">
      <div className="relative">
        <div className="aspect-square overflow-hidden rounded-full">
          <MenuImage
            image={item.image}
            fallbackAlt={name}
            lang={lang}
            sizes="(min-width: 1024px) 560px, (min-width: 768px) 480px, 260px"
            priority
            aspectClass="h-full"
            className="scale-[1.12] object-[43%_50%]"
          />
        </div>
        <span
          aria-hidden="true"
          className={`absolute bottom-1 right-1 flex items-center justify-center rounded-full bg-brand font-bold text-paper ${
            item.priceMax ? "h-12 px-4 text-lg md:h-14 md:text-xl" : "size-16 text-xl md:size-20 md:text-2xl"
          }`}
        >
          {boardPrice(item.price, item.priceMax)}
        </span>
      </div>
      <figcaption className="mt-2 text-center text-lg font-bold uppercase">{name}</figcaption>
    </figure>
  );
}

/**
 * Thanh tab dính: một link neo cho mỗi khung (Phở bò · Súp · …) + món thêm. Điện thoại dính sát đỉnh (header không dính),
 * máy tính dính dưới header. Không JS – trình duyệt tự cuộn tới neo; `.menu-anchor` chừa chỗ cho thanh này.
 */
function SectionTabs({ boxes, lang }: { boxes: BoardBox<PublicMenuCategory>[]; lang: Lang }) {
  const t = ui[lang];
  const tabs: { href: string; label: string }[] = [];
  for (const box of boxes) {
    const [first] = box.categories;
    if (first) tabs.push({ href: `#${box.kind === "pho" ? PHO_ANCHOR : first.slug}`, label: box.kind === "pho" ? t.phoBox : pick(first.nameVi, first.nameEn, lang) });
    for (const extra of box.extras) tabs.push({ href: `#${extra.slug}`, label: pick(extra.nameVi, extra.nameEn, lang) });
  }
  return (
    <nav
      aria-label={t.menuSections}
      className="sticky top-0 z-20 -mx-3 mt-4 border-b border-brass/60 bg-[#fbf6ec] px-3 sm:-mx-6 sm:px-6 md:top-16 md:-mx-10 md:px-10"
    >
      <ul className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
        {tabs.map((tab) => (
          <li key={tab.href} className="shrink-0">
            <a
              href={tab.href}
              className="flex min-h-11 items-center whitespace-nowrap px-3 text-[0.95rem] font-semibold text-ink hover:text-brand"
            >
              {tab.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** "● Đang mở · đến 10:00 tối" – tính lúc khách xem (không theo lúc build), nên nằm riêng trong Suspense. */
async function BoardStatus({ lang }: { lang: Lang }) {
  await connection();
  const branch = await getMainBranch();
  if (!branch) return null;
  const change = nextChange(branch.openingHours, branch.specialHours);
  return (
    <span className="flex items-center gap-2 font-semibold">
      <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${change.isOpen ? "bg-[#3f8f3a]" : "bg-ink-soft/50"}`} />
      {describeNextChange(change, lang)}
    </span>
  );
}
