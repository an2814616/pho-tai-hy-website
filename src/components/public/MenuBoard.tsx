import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { directionsUrl, formatPhone, phoneDigits, zaloUrl } from "@/lib/branch-links";
import { describeNextChange, nextChange } from "@/lib/hours";
import { formatPrice, menuItemPath, pick, ui, type Lang } from "@/lib/i18n";
import {
  addOnName,
  combinations,
  GUIDE_MEATS,
  isAddOn,
  meatGuidePrices,
  menuSheet,
  sheetPrice,
  type GuideMeat,
  type MeatGuidePrices,
} from "@/lib/menu-layout";
import { SEED_ADDRESS, SEED_PHONE } from "@/lib/placeholders";
import { getMainBranch } from "@/server/dal/branch";
import { getPublicMenu, type PublicMenuCategory, type PublicMenuItem } from "@/server/dal/menu";
import { LinkPendingHint } from "./LinkPendingHint";

/**
 * Trang Thực đơn trình bày theo tờ menu in của quán (2 mặt PDF, 19/12/2026): nền tối đồng bộ trang chủ, ô logo đỏ + "PHỞ TÀI HY" chữ đứng
 * (font Anton), khung viền đồng bo góc có tiêu đề chen giữa viền trên, dòng "TÊN MÓN ··· 55" (đơn vị 1.000đ), khung Món gọi
 * thêm 2 cột với nhãn giá "+30", dải Nước uống; dưới là mặt 2 "Gợi ý chọn thịt" ghép tự động từ giá trong CMS.
 * Điện thoại: cuộn dọc, một khung một hàng; máy tính: 2 khung một hàng. Thanh mục dính trên cùng (link neo, không JS).
 * Mọi món là chữ thật + link tới trang món. Dữ liệu có cache và KHÔNG bọc `<Suspense>` (khối lớn trong Suspense bị React
 * để ẩn chờ JS → tắt JS không thấy món nào); chỉ trạng thái mở cửa nằm trong Suspense.
 */
export async function MenuBoard({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const [categories, branch] = await Promise.all([getPublicMenu(), getMainBranch()]);
  const sheet = menuSheet(categories);
  const guide = meatGuidePrices(categories);
  const hasGuide = guide.two !== null || guide.three !== null;

  const tabs: { href: string; label: string }[] = [
    ...sheet.boxes.map((c) => ({ href: `#${c.slug}`, label: pick(c.nameVi, c.nameEn, lang) })),
    ...(sheet.extras.length > 0 ? [{ href: `#${EXTRAS_ANCHOR}`, label: t.extrasBox }] : []),
    ...sheet.drinks.map((c) => ({ href: `#${c.slug}`, label: pick(c.nameVi, c.nameEn, lang) })),
    ...(hasGuide ? [{ href: `#${GUIDE_ANCHOR}`, label: t.guideTab }] : []),
  ];

  return (
    <div className="menu-sheet mx-auto max-w-5xl rounded-lg bg-board px-3 pb-8 pt-5 text-paper sm:px-5 md:px-10 md:pb-12 md:pt-10">
      <header className="flex items-center gap-3 md:gap-6">
        <span className="flex size-[4.5rem] shrink-0 items-center justify-center rounded-xl bg-brand md:size-28 md:rounded-2xl">
          {/* eslint-disable-next-line @next/next/no-img-element -- logo nhỏ có sẵn trong public/, không cần tối ưu */}
          <img src="/images/logo-mark.png" alt="" width={421} height={601} className="h-14 w-auto md:h-[5.5rem]" />
        </span>
        <h1 className="min-w-0">
          <span className="block font-menu text-[2.75rem] uppercase leading-[0.95] text-brass-light min-[400px]:text-5xl md:text-7xl">
            {t.siteName}
          </span>
          <span className="mt-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-brass-light md:text-sm">
            {t.menuTitle}
          </span>
        </h1>
      </header>

      {branch && (
        <div className="mt-4 flex flex-col gap-x-8 gap-y-1 border-y border-brass/70 py-2 text-[0.8rem] font-semibold uppercase sm:flex-row sm:flex-wrap sm:justify-between md:mt-5 md:text-sm">
          {branch.address !== SEED_ADDRESS && (
            <span>
              {t.address}: {branch.address}
            </span>
          )}
          {branch.phone !== SEED_PHONE && (
            <a href={`tel:${phoneDigits(branch.phone)}`} className="shrink-0 tabular-nums hover:text-brass-light">
              {t.hotline}: {formatPhone(branch.phone)}
            </a>
          )}
        </div>
      )}
      {branch && (
        <p className="mt-2 text-sm">
          <Suspense fallback={<span aria-hidden="true" className="block h-5" />}>
            <BoardStatus lang={lang} />
          </Suspense>
        </p>
      )}

      {tabs.length > 1 && <SectionTabs tabs={tabs} label={t.menuSections} />}

      {categories.length === 0 && <p className="py-12 text-center text-paper/75">{t.emptyMenu}</p>}

      {sheet.boxes.length > 0 && (
        <div className="mt-9 grid gap-x-6 gap-y-9 md:mt-11 md:grid-cols-2 md:gap-y-10">
          {sheet.boxes.map((category) => (
            <Frame key={category.id} id={category.slug} title={pick(category.nameVi, category.nameEn, lang)}>
              <ul>
                {category.items.map((item) => (
                  <Row key={item.id} item={item} lang={lang} />
                ))}
              </ul>
            </Frame>
          ))}
        </div>
      )}

      {sheet.extras.length > 0 && (
        <Frame id={EXTRAS_ANCHOR} title={t.extrasBox} className="mt-9 md:mt-10">
          <div className="grid gap-6 md:grid-cols-2 md:gap-0 md:divide-x-2 md:divide-brass/60">
            {sheet.extras.map((category) => (
              <ExtrasColumn key={category.id} category={category} lang={lang} />
            ))}
          </div>
        </Frame>
      )}

      {sheet.drinks.map((category) => (
        <section
          key={category.id}
          id={category.slug}
          aria-labelledby={`${category.slug}-title`}
          className="menu-anchor mt-9 border-t-2 border-brass/60 pt-5 md:mt-10 md:flex md:gap-10 md:pt-6"
        >
          <h2 id={`${category.slug}-title`} className={`${menuHeading} shrink-0 whitespace-nowrap text-[2.4rem] md:text-5xl`}>
            {pick(category.nameVi, category.nameEn, lang)}
          </h2>
          <ul className="mt-2 flex-1 gap-x-10 sm:columns-2 md:mt-0 [&>li]:break-inside-avoid">
            {category.items.map((item) => (
              <Row key={item.id} item={item} lang={lang} />
            ))}
          </ul>
        </section>
      ))}

      {categories.length > 0 && <PriceUnit lang={lang} />}

      {hasGuide && <MeatGuide prices={guide} lang={lang} />}

      {branch && (
        <p className="mt-10 grid grid-cols-3 gap-2 border-t border-brass/60 pt-6 sm:gap-4 md:mx-auto md:max-w-2xl md:border-0">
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

const EXTRAS_ANCHOR = "mon-goi-them";
const GUIDE_ANCHOR = "goi-y-chon-thit";
const contactButton = "flex min-h-12 items-center justify-center rounded-lg px-2 text-center font-semibold";
const contactOutline = "border-2 border-brass text-brass-light hover:bg-brand hover:text-paper";
/** Chữ tiêu đề kiểu tờ menu in: Anton, đồng sáng, viết hoa. */
const menuHeading = "font-menu uppercase leading-none text-brass-light";
/** Tiêu đề chen giữa viền trên của khung (nền che viền phía sau). */
const notch = `absolute left-1/2 top-0 flex w-max max-w-[92%] -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-2 whitespace-nowrap bg-board px-2 text-center md:gap-3 md:px-4 ${menuHeading}`;
const pill = "inline-flex shrink-0 items-center rounded-md bg-[#8a5f1f] px-2 py-0.5 text-sm font-bold uppercase tabular-nums text-white";

/** Khung viền đồng bo góc, tiêu đề chen giữa viền trên. */
function Frame({ id, title, className = "", children }: { id: string; title: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`menu-anchor relative rounded-2xl border-2 border-brass/70 px-4 pb-4 pt-8 md:px-7 md:pb-6 md:pt-10 ${className}`}>
      <h2 id={`${id}-title`} className={`${notch} text-[1.75rem] md:text-[2.15rem]`}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Dòng "TÊN MÓN ······ 55": cả dòng là link tới trang món. `price` thay cho giá thường (nhãn "+30", "Miễn phí"). */
function Row({ item, lang, name, price }: { item: PublicMenuItem; lang: Lang; name?: string; price?: ReactNode }) {
  return (
    <li data-dish={item.slug} className="relative">
      <Link
        href={menuItemPath(lang, item.slug)}
        className="group flex min-h-10 items-center justify-between gap-3 py-1 md:min-h-11"
      >
        <span className="min-w-0 text-[0.95rem] font-bold uppercase leading-snug group-hover:text-brass-light md:text-[1.05rem]">
          {name ?? pick(item.nameVi, item.nameEn, lang)}
          <SoldOut item={item} lang={lang} />
          <LinkPendingHint />
        </span>
        {price ?? (
          <data
            value={item.price}
            title={formatPrice(item.price, lang, item.priceMax)}
            className="shrink-0 text-[1.05rem] font-bold tabular-nums md:text-lg"
          >
            {sheetPrice(item.price, item.priceMax)}
          </data>
        )}
      </Link>
    </li>
  );
}

/**
 * Một cột của khung Món gọi thêm. Kiểu Thẻ giá (topping): mọi món có nhãn "+30", xếp 2 cột nhỏ.
 * Kiểu Món gọi thêm (súp & ăn kèm): giá thường; món có chữ "thêm" trong tên → nhãn "+10"; món 0đ → nhãn "Miễn phí".
 */
function ExtrasColumn({ category, lang }: { category: PublicMenuCategory; lang: Lang }) {
  const t = ui[lang];
  const allTags = category.layout !== "LIST";
  return (
    <div id={category.slug} className="menu-anchor md:px-7 md:first:pl-0 md:last:pr-0">
      <h3 className="mb-1.5 text-sm font-bold uppercase tracking-[0.12em] text-brass-light md:text-base">
        {pick(category.nameVi, category.nameEn, lang)}
      </h3>
      <ul className={allTags ? "columns-2 gap-x-5 [&>li]:break-inside-avoid" : ""}>
        {category.items.map((item) => {
          const addOn = allTags || isAddOn(item.nameVi);
          const tag = item.price === 0 ? t.free : addOn ? `+${sheetPrice(item.price, item.priceMax)}` : null;
          const name = pick(item.nameVi, item.nameEn, lang);
          return (
            <Row
              key={item.id}
              item={item}
              lang={lang}
              name={addOn && item.price > 0 ? addOnName(name) : name}
              price={
                tag && (
                  <data value={item.price} title={formatPrice(item.price, lang, item.priceMax)} className={pill}>
                    {tag}
                  </data>
                )
              }
            />
          );
        })}
      </ul>
    </div>
  );
}

function SoldOut({ item, lang }: { item: PublicMenuItem; lang: Lang }) {
  if (item.isAvailable) return null;
  return <span className="ml-2 text-sm font-semibold normal-case text-paper/75">· {ui[lang].soldOut}</span>;
}

function PriceUnit({ lang }: { lang: Lang }) {
  return <p className="mt-7 text-center text-sm italic text-paper/75">{ui[lang].priceUnit}</p>;
}

/** Giá trong huy hiệu tròn đỏ (mặt 2 tờ menu in). */
function Badge({ vnd }: { vnd: number }) {
  return (
    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand font-menu text-base min-[400px]:size-10 min-[400px]:text-lg leading-none text-paper ring-2 ring-brass ring-offset-2 ring-offset-board md:size-12 md:text-xl">
      {sheetPrice(vnd)}
    </span>
  );
}

/**
 * Mặt 2 "Gợi ý chọn thịt cho tô phở": ghép tự động 5 loại thịt (GUIDE_MEATS) thành 10 cặp + 10 bộ ba, giá lấy từ món
 * "Phở tô nhỏ" / "Phở 1 món" / "Phở 2 món" / "Phở 3 món" (+ "Phở 3 món" trong danh mục thố đá). Chỉ để xem, không link.
 * Thẻ xếp theo cột (CSS columns) như tờ in: cột trái Tái · Nạm, Tái · Gầu, … đọc từ trên xuống.
 */
function MeatGuide({ prices, lang }: { prices: MeatGuidePrices; lang: Lang }) {
  const t = ui[lang];
  const meatName = (meat: GuideMeat) => (lang === "vi" ? meat.vi : meat.en);
  const label = (meats: GuideMeat[]) => meats.map(meatName).join(" · ");
  const caption = (prefix: string, meats: GuideMeat[]) => `${prefix} - ${meats.map(meatName).join(", ")}`;
  const cardTitle = `${menuHeading} text-[1.35rem] md:text-2xl`;
  const cardPrice = "font-menu text-[1.7rem] leading-none text-brass-light md:text-3xl";

  return (
    <section id={GUIDE_ANCHOR} aria-labelledby={`${GUIDE_ANCHOR}-title`} className="menu-anchor mt-12 border-t-2 border-brass/60 pt-8 md:mt-14 md:pt-10">
      <h2 id={`${GUIDE_ANCHOR}-title`} className={`${menuHeading} text-center text-[2.1rem] md:text-5xl`}>
        {t.guideTitle}
      </h2>

      {(prices.small !== null || prices.one !== null) && (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border-2 border-brass/70 px-4 py-3 md:mt-8 md:flex-row md:items-center md:gap-6 md:px-7">
          <p className={`${menuHeading} flex shrink-0 items-center gap-2.5 text-2xl md:text-[1.75rem]`}>
            {prices.small !== null && (
              <>
                {t.guideSmall} <Badge vnd={prices.small} />
              </>
            )}
            {prices.one !== null && (
              <>
                <span className={prices.small !== null ? "ml-3" : ""}>{t.guideOne}</span> <Badge vnd={prices.one} />
              </>
            )}
          </p>
          <div className="border-t border-brass/60 pt-2 md:border-l-2 md:border-t-0 md:pl-6 md:pt-0">
            <p className={`${menuHeading} text-2xl md:text-[1.75rem]`}>{label([...GUIDE_MEATS])}</p>
            <p className="mt-1 text-sm font-semibold">{t.guidePickOne}</p>
          </div>
        </div>
      )}

      {prices.two !== null && (
        <GuideFrame title={<>{t.guideTwo} <Badge vnd={prices.two} /></>}>
          <ul className="gap-3 sm:columns-2">
            {combinations(GUIDE_MEATS, 2).map((meats) => (
              <li key={label(meats)} className={guideCard}>
                <span className="min-w-0">
                  <span className={`block ${cardTitle}`}>{label(meats)}</span>
                  <span className="mt-1 block text-sm font-semibold">{caption(t.guideTwo, meats)}</span>
                </span>
                <span className={cardPrice}>{sheetPrice(prices.two!)}</span>
              </li>
            ))}
          </ul>
        </GuideFrame>
      )}

      {prices.three !== null && (
        <GuideFrame
          title={
            <>
              {t.guideThree} <Badge vnd={prices.three} />
              {prices.threeStone !== null && (
                <>
                  <span aria-hidden="true" className="mx-1 h-8 w-0.5 bg-brass/70" />
                  {t.guideStone} <Badge vnd={prices.threeStone} />
                </>
              )}
            </>
          }
        >
          {prices.threeStone !== null && <p className="mb-4 text-center text-sm italic">{t.guideStoneNote}</p>}
          <ul className="gap-3 sm:columns-2">
            {combinations(GUIDE_MEATS, 3).map((meats) => (
              <li key={label(meats)} className={guideCard}>
                <span className="min-w-0">
                  <span className={`block ${cardTitle}`}>{label(meats)}</span>
                  <span className="mt-1 block text-sm font-semibold">{caption(t.guideThree, meats)}</span>
                </span>
                {prices.threeStone !== null ? (
                  <span className="grid shrink-0 grid-cols-[auto_auto] items-baseline gap-x-2 text-right">
                    <span className="text-xs font-bold uppercase">{t.guideBowl}</span>
                    <span className="font-menu text-2xl leading-tight text-brass-light">{sheetPrice(prices.three!)}</span>
                    <span className="text-xs font-bold uppercase">{t.guideStone}</span>
                    <span className="font-menu text-2xl leading-tight text-brass-light">{sheetPrice(prices.threeStone)}</span>
                  </span>
                ) : (
                  <span className={cardPrice}>{sheetPrice(prices.three!)}</span>
                )}
              </li>
            ))}
          </ul>
        </GuideFrame>
      )}

      <PriceUnit lang={lang} />
    </section>
  );
}

const guideCard =
  "mb-3 flex break-inside-avoid items-center justify-between gap-3 rounded-lg border border-brass/60 bg-paper/[0.05] px-4 py-2.5";

function GuideFrame({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="relative mt-10 rounded-2xl border-2 border-brass/70 px-3 pb-1 pt-9 md:mt-12 md:px-6 md:pt-11">
      <h3 className={`${notch} text-[1.4rem] min-[400px]:text-[1.75rem] md:text-[2.15rem]`}>{title}</h3>
      {children}
    </div>
  );
}

/** Thanh mục: một link neo cho mỗi khung, dính trên cùng khi cuộn (điện thoại: đỉnh màn hình; máy tính: dưới header). */
function SectionTabs({ tabs, label }: { tabs: { href: string; label: string }[]; label: string }) {
  return (
    <nav
      aria-label={label}
      className="sticky top-0 z-20 -mx-3 mt-4 border-b border-brass/60 bg-board px-1 sm:-mx-5 sm:px-3 md:top-16 md:-mx-10 md:px-8"
    >
      <ul className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
        {tabs.map((tab) => (
          <li key={tab.href} className="shrink-0">
            <a
              href={tab.href}
              className="flex min-h-11 items-center whitespace-nowrap px-2.5 text-[0.95rem] font-semibold text-paper hover:text-brass-light md:px-3"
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
      <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${change.isOpen ? "bg-[#9fd49a]" : "bg-paper/50"}`} />
      {describeNextChange(change, lang)}
    </span>
  );
}
