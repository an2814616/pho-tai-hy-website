import Link from "next/link";
import { BrandMark } from "./BrandMark";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { directionsUrl, formatPhone, phoneDigits, zaloUrl } from "@/lib/branch-links";
import { describeNextChange, nextChange } from "@/lib/hours";
import { formatPrice, menuItemPath, pick, ui, type Lang } from "@/lib/i18n";
import { boardPrice, bookPages, menuBoxes, type BoardBox } from "@/lib/menu-layout";
import { SEED_ADDRESS, SEED_PHONE } from "@/lib/placeholders";
import { getMainBranch } from "@/server/dal/branch";
import { getPublicMenu, type PublicMenuCategory, type PublicMenuItem } from "@/server/dal/menu";
import { LinkPendingHint } from "./LinkPendingHint";
import { MenuBookPager } from "./MenuBookPager";
import { MenuImage } from "./MenuImage";
import { BowlMotif } from "./icons";
import { mediaDefaultSrc, mediaSrcSet } from "@/lib/media";

/**
 * Trang Thực đơn: một tờ menu theo đúng tờ menu in của quán – giấy kem, tiêu đề đỏ chen giữa viền đỏ bo góc, dòng
 * "tên ······ giá", món thêm nền be với nhãn giá vàng. Điện thoại: cuốn sổ lật ngang, mỗi trang vừa một màn hình (bìa →
 * từng khung → liên hệ; `.menu-book` trong globals.css). Máy tính: tờ menu xếp dọc, thanh tab dính (link neo, không JS).
 * Trạng thái mở cửa là phần duy nhất trong Suspense. Không đặt món, không ô tìm.
 * Mọi món là chữ thật + link tới trang món. Dữ liệu có cache và KHÔNG bọc `<Suspense>`: khối lớn trong Suspense bị React
 * để ẩn chờ JS → tắt JS không thấy món nào.
 */
export async function MenuBoard({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const [categories, branch] = await Promise.all([getPublicMenu(), getMainBranch()]);
  const boxes = menuBoxes(categories);
  const phoBox = boxes.find((box) => box.kind === "pho");
  const photo = phoBox ? boxPhoto(phoBox.categories) : null;
  const firstAnchor = boxes[0] && boxAnchor(boxes[0]);

  return (
    // Điện thoại: thanh tab + cuốn sổ (`.menu-book`) lật ngang từng trang. Máy tính: cuốn sổ `md:contents` → các trang
    // thành phần tử của cột flex, `md:order-*` xếp lại đúng tờ menu in: bìa → thanh tab dính → các khung → liên hệ.
    <div className="paper-sheet mx-auto flex max-w-5xl flex-col rounded-lg bg-[#fbf6ec] text-ink md:px-10 md:pb-12 md:pt-10">
      {boxes.length > 1 && <SectionTabs boxes={boxes} lang={lang} />}
      <div id={BOOK_ID} className="menu-book md:contents">
        <Page className="md:order-1" leafClassName="flex flex-col px-4 pb-4 pt-5 md:block md:p-0">
          <header className="md:flex md:items-start md:justify-between md:gap-8">
            {/* Biển hiệu đỏ như đầu trang. Điện thoại: địa chỉ + SĐT dời sang trang cuối để bìa vừa màn hình. */}
            <div className="min-w-0">
              <h1>
                <BrandMark name={t.siteName} size="lg" />{" "}
                <span className="mt-3 block text-[0.95rem] font-semibold uppercase tracking-[0.16em] text-ink md:text-lg">
                  {t.menuTitle}
                </span>
              </h1>
              <p className="mt-1.5 font-display text-[1.05rem] italic leading-snug text-ink-soft md:text-xl">{t.brothStory}</p>
            </div>
            {photo && <Photo item={photo} lang={lang} />}
          </header>
          {branch && (
            <div className="mt-4 flex flex-col gap-x-8 gap-y-0.5 border-y border-brass/60 py-2 md:py-2.5 text-sm font-medium sm:flex-row sm:flex-wrap sm:justify-between md:mt-6">
              <Suspense fallback={<span aria-hidden="true" className="h-5" />}>
                <BoardStatus lang={lang} />
              </Suspense>
              {branch.address !== SEED_ADDRESS && (
                <span className="max-md:hidden">
                  {t.address}: {branch.address}
                </span>
              )}
              {branch.phone !== SEED_PHONE && (
                <span className="shrink-0 tabular-nums max-md:hidden">
                  {t.phone}: {formatPhone(branch.phone)}
                </span>
              )}
            </div>
          )}
          {firstAnchor && (
            <div className="mt-auto flex justify-center pt-4 md:hidden">
              <a
                href={`#${firstAnchor}`}
                className="flex min-h-11 items-center gap-2 rounded-full border-2 border-brand px-5 font-semibold text-brand active:bg-brand active:text-paper"
              >
                {t.swipeHint} <span aria-hidden="true">→</span>
              </a>
            </div>
          )}
        </Page>

        {boxes.length === 0 && <p className="menu-page py-12 text-center text-ink-soft md:order-3">{t.emptyMenu}</p>}
        {boxes.map((box) => (
          <Box key={(box.categories[0] ?? box.extras[0]).id} box={box} lang={lang} />
        ))}

        {branch && (
          <Page
            className="md:order-4 md:mt-9 md:border-t md:border-brass/60 md:pt-5"
            leafClassName="flex flex-col justify-center gap-5 px-4 py-5 md:block md:p-0"
          >
            {/* Trang cuối trên điện thoại: nhắc lại địa chỉ + số điện thoại (máy tính đã có ở đầu tờ). */}
            <div className="space-y-1 text-center md:hidden">
              <BrandMark name={t.siteName} size="sm" />
              {branch.address !== SEED_ADDRESS && <p className="pt-3 font-medium">{branch.address}</p>}
              {branch.phone !== SEED_PHONE && <p className="font-semibold tabular-nums">{formatPhone(branch.phone)}</p>}
            </div>
            <p className="grid grid-cols-3 gap-2 sm:gap-4 md:mx-auto md:max-w-2xl">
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
          </Page>
        )}
      </div>
    </div>
  );
}

const contactButton = "flex min-h-12 items-center justify-center rounded-lg px-2 text-center font-semibold";
const contactOutline = "border-2 border-brand text-brand hover:bg-brand hover:text-paper";
/** Neo của khung Phở bò (các danh mục bên trong giữ neo riêng theo slug). */
const PHO_ANCHOR = "pho-bo";
/** Id của cuốn sổ (điện thoại) – `MenuBookPager` tìm các trang trong đó. */
const BOOK_ID = "menu-book";
const boxTitle = "text-[1.7rem] font-bold uppercase leading-none tracking-tight text-brand md:text-4xl";

/**
 * Một trang của cuốn sổ (điện thoại). Ba lớp: `.menu-page` đứng yên – điểm snap + view timeline `--page`; `.menu-leaf` là
 * tờ giấy được ghim + gập khi lật (globals.css); `.menu-leaf-body` cuộn dọc bên trong (để overflow không cắt bóng đổ). Tách lớp vì Chrome tính điểm snap theo vị trí đã biến đổi – gập ngay trên
 * phần tử snap làm nút › nhảy 2 trang. Máy tính: hai lớp là khối thường.
 */
function Page({ id, className = "", leafClassName, children }: { id?: string; className?: string; leafClassName: string; children: ReactNode }) {
  return (
    <section id={id} className={`menu-page menu-anchor ${className}`}>
      <div className="menu-leaf">
        <div className={`menu-leaf-body ${leafClassName}`}>{children}</div>
      </div>
    </section>
  );
}

/** Neo của trang đầu một khung (để link "Vuốt để lật" và thanh tab trỏ tới). */
function boxAnchor(box: BoardBox<PublicMenuCategory>): string {
  if (box.kind === "pho") return PHO_ANCHOR;
  return (box.categories[0] ?? box.extras[0]).slug;
}

/** Tiêu đề chen giữa viền trên của khung đỏ. */
const notch = `absolute left-1/2 top-0 w-max max-w-[85%] -translate-x-1/2 -translate-y-1/2 bg-[#fbf6ec] px-4 text-center ${boxTitle}`;

/**
 * Một khung viền đỏ bo góc; tiêu đề chen giữa viền trên. Máy tính: cả khung là một khối (Phở bò gồm nhiều danh mục +
 * món thêm). Điện thoại: khung `max-md:contents`, mỗi trang (`bookPages`) tự có khung đỏ + tiêu đề riêng; món thêm là
 * một trang riêng.
 */
function Box({ box, lang }: { box: BoardBox<PublicMenuCategory>; lang: Lang }) {
  const t = ui[lang];
  const isPho = box.kind === "pho";
  const [first] = box.categories;
  const title = isPho ? t.phoBox : first && pick(first.nameVi, first.nameEn, lang);
  const pages = bookPages(box.categories, (category) => category.items.length);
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
    <div className="max-md:contents md:relative md:order-3 md:mt-11 md:flex md:flex-col md:gap-5 md:rounded-2xl md:border md:border-brand/50 md:px-8 md:pb-7 md:pt-11">
      {title && <h2 className={`max-md:hidden ${notch}`}>{title}</h2>}
      {pages.map((page, index) => (
        <Page key={page[0].id} id={index === 0 ? boxAnchor(box) : undefined} leafClassName="px-2 pb-2 pt-5 md:p-0">
          <div className="relative min-h-full rounded-2xl border border-brand/50 px-2.5 pb-2 pt-7 md:min-h-0 md:rounded-none md:border-0 md:p-0">
            {title && <h2 className={`md:hidden ${notch}`}>{title}</h2>}
            <div className="space-y-3 md:space-y-5">{page.map(renderCategory)}</div>
          </div>
        </Page>
      ))}
      {box.extras.map((category) => (
        <Page key={category.id} id={category.slug} className="md:mt-4" leafClassName="px-3 pb-3 pt-5 md:p-0">
          <div className="relative min-h-full rounded-lg bg-[#f5e3c8] px-3 pb-3 pt-7 sm:px-5 md:min-h-0">
            <h3 className="absolute inset-x-0 top-0 -translate-y-1/2 text-center text-xl font-bold uppercase leading-none text-brand md:text-2xl">
              {pick(category.nameVi, category.nameEn, lang)}
            </h3>
            <ul className="grid grid-cols-2 gap-x-4 md:gap-x-8 lg:grid-cols-3">
              {category.items.map((item) => (
                <li key={item.id} data-dish={item.slug} className="relative">
                  <Link
                    href={menuItemPath(lang, item.slug)}
                    className="flex min-h-10 items-center justify-between gap-2 text-[0.95rem] hover:text-brand md:min-h-11 md:gap-3 md:text-base"
                  >
                    <span className="min-w-0 font-medium leading-snug">
                      {extraName(item, lang)}
                      <SoldOut item={item} lang={lang} />
                      <LinkPendingHint />
                    </span>
                    <data
                      value={item.price}
                      title={formatPrice(item.price, lang, item.priceMax)}
                      className="shrink-0 rounded-sm bg-[#8a5f1f] px-1.5 py-0.5 text-sm font-bold tabular-nums text-white md:px-2"
                    >
                      +{boardPrice(item.price, item.priceMax)}
                    </data>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Page>
      ))}
    </div>
  );
}

const isSingle = (category: PublicMenuCategory) =>
  category.items.length === 1 && category.items[0].nameVi === category.nameVi;

/**
 * Ảnh vuông nhỏ (tải khi cuộn tới) – 40px trên điện thoại, 56px trên máy tính. Chưa có ảnh: máy tính giữ ô nền giấy có
 * tô phở mờ cho thẳng hàng; điện thoại bỏ hẳn ô để dòng thấp, trang vừa màn hình. Tên món đứng cạnh nên ảnh để alt rỗng.
 */
function RowThumb({ item, hideOnPhone }: { item: PublicMenuItem; hideOnPhone: boolean }) {
  const box = `size-10 shrink-0 rounded-md ring-1 ring-ink/10 md:size-14 ${hideOnPhone ? "max-md:hidden" : ""}`;
  if (!item.image) {
    return (
      <span aria-hidden="true" className={`${box} flex items-center justify-center bg-paper-deep max-md:hidden`}>
        <BowlMotif className="w-9 text-ink/25" />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- ảnh đã nén sẵn nhiều cỡ bằng sharp, phục vụ qua /media
    <img
      src={mediaDefaultSrc(item.image)}
      srcSet={mediaSrcSet(item.image)}
      sizes="(min-width: 768px) 56px, 40px"
      alt=""
      width={item.image.width}
      height={item.image.height}
      loading="lazy"
      decoding="async"
      className={`${box} bg-paper-deep object-cover transition-transform group-hover:scale-[1.04]`}
    />
  );
}

/**
 * Dòng kiểu menu nhà hàng: [ảnh nhỏ] "Tên món ········ 55K" – tên + giá cho gọn (yêu cầu chủ quán 05/12/2026), ảnh vuông
 * nhỏ để khách nhìn là chọn được (07/12/2026). Mô tả món xem ở trang chi tiết và vẫn có trong JSON-LD `Menu`.
 * Xếp 2 cột đọc từ trên xuống: điện thoại từ 10 món (để trang vừa màn hình), máy tính từ 5 món.
 */
function Rows({ items, lang }: { items: PublicMenuItem[]; lang: Lang }) {
  // Điện thoại 2 cột: cột chỉ ~150px nên bỏ ảnh nhỏ, nhãn "Món của quán" thu thành ★ – tên món giữ trên một dòng.
  const twoColumnsOnPhone = items.length >= 10;
  const columns = twoColumnsOnPhone ? "columns-2 gap-3 md:gap-10" : items.length >= 5 ? "md:columns-2 md:gap-10" : "";
  return (
    <ul className={columns}>
      {items.map((item) => {
        return (
          <li key={item.id} data-dish={item.slug} className="relative break-inside-avoid">
            <Link
              href={menuItemPath(lang, item.slug)}
              className={`group flex items-center gap-2 py-1 md:min-h-11 md:gap-3 md:py-1.5 ${twoColumnsOnPhone ? "min-h-9" : "min-h-10"}`}
            >
              <RowThumb item={item} hideOnPhone={twoColumnsOnPhone} />
              <span className="flex min-w-0 flex-1 items-baseline justify-between gap-1.5 md:justify-start md:gap-2">
                <span className={`min-w-0 font-semibold leading-snug group-hover:text-brand md:text-[1.05rem] ${twoColumnsOnPhone ? "text-[0.9rem]" : "text-[0.95rem]"}`}>
                  {pick(item.nameVi, item.nameEn, lang)}
                  <HouseSpecial item={item} lang={lang} compactOnPhone={twoColumnsOnPhone} />
                  <SoldOut item={item} lang={lang} />
                  <LinkPendingHint />
                </span>
                <span
                  aria-hidden="true"
                  className={`min-w-2 flex-1 translate-y-[-0.3em] border-b-2 border-dotted border-ink/30 md:block md:min-w-6 ${twoColumnsOnPhone ? "max-md:hidden" : ""}`}
                />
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
function HouseSpecial({ item, lang, compactOnPhone }: { item: PublicMenuItem; lang: Lang; compactOnPhone: boolean }) {
  if (!item.isFeatured) return null;
  const label = ui[lang].houseSpecial;
  const badge = (
    <span
      className={`ml-2 inline-block whitespace-nowrap rounded-sm border border-brand/60 px-1.5 align-[0.15em] text-[0.68rem] font-semibold uppercase leading-[1.3rem] tracking-wide text-brand ${
        compactOnPhone ? "max-md:hidden" : ""
      }`}
    >
      {label}
    </span>
  );
  if (!compactOnPhone) return badge;
  return (
    <>
      {badge}
      <span title={label} className="ml-1 text-brand md:hidden">
        <span aria-hidden="true">★</span>
        <span className="sr-only">{label}</span>
      </span>
    </>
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

/** Tô phở cắt tròn + tên món + huy hiệu giá tròn đỏ – nằm ở bìa (điện thoại: giữa trang; máy tính: bên phải tiêu đề). */
function Photo({ item, lang }: { item: PublicMenuItem; lang: Lang }) {
  const name = pick(item.nameVi, item.nameEn, lang);
  return (
    <figure className="mx-auto mt-4 w-36 min-[380px]:w-40 md:mx-0 md:mt-0 md:w-52 md:shrink-0">
      <div className="relative">
        <div className="aspect-square overflow-hidden rounded-full">
          <MenuImage
            image={item.image}
            fallbackAlt={name}
            lang={lang}
            sizes="(min-width: 768px) 240px, 180px"
            priority
            aspectClass="h-full"
            className="scale-[1.12] object-[43%_50%]"
          />
        </div>
        <span
          aria-hidden="true"
          className={`absolute bottom-1 right-1 flex items-center justify-center rounded-full bg-brand font-bold text-paper ${
            item.priceMax ? "h-9 px-3 text-sm md:h-12 md:px-4 md:text-lg" : "size-12 text-base md:size-16 md:text-xl"
          }`}
        >
          {boardPrice(item.price, item.priceMax)}
        </span>
      </div>
      <figcaption className="mt-1.5 text-center text-sm font-bold uppercase md:mt-2 md:text-base">{name}</figcaption>
    </figure>
  );
}

/**
 * Thanh tab: một link neo cho mỗi khung (Phở bò · Súp · …) + món thêm. Điện thoại: nằm trên cuốn sổ (sổ vừa màn hình nên
 * không cần dính), bấm là lật tới trang đó. Máy tính: dính dưới header, nằm dưới bìa. Không JS – trình duyệt tự cuộn tới
 * neo; `.menu-anchor` chừa chỗ cho thanh này.
 */
function SectionTabs({ boxes, lang }: { boxes: BoardBox<PublicMenuCategory>[]; lang: Lang }) {
  const t = ui[lang];
  const tabs: { href: string; label: string }[] = [];
  for (const box of boxes) {
    const [first] = box.categories;
    if (first) tabs.push({ href: `#${boxAnchor(box)}`, label: box.kind === "pho" ? t.phoBox : pick(first.nameVi, first.nameEn, lang) });
    for (const extra of box.extras) tabs.push({ href: `#${extra.slug}`, label: pick(extra.nameVi, extra.nameEn, lang) });
  }
  return (
    <nav
      aria-label={t.menuSections}
      className="z-20 flex items-center border-b border-brass/60 bg-[#fbf6ec] px-2 md:sticky md:top-16 md:order-2 md:-mx-10 md:mt-4 md:px-10"
    >
      <ul className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none]">
        {tabs.map((tab) => (
          <li key={tab.href} className="shrink-0">
            <a
              href={tab.href}
              className="flex min-h-11 items-center whitespace-nowrap px-2.5 text-[0.95rem] font-semibold text-ink hover:text-brand md:px-3"
            >
              {tab.label}
            </a>
          </li>
        ))}
      </ul>
      <MenuBookPager bookId={BOOK_ID} label={t.pageLabel} />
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
