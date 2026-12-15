import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { directionsUrl, formatPhone, phoneDigits, zaloUrl } from "@/lib/branch-links";
import {
  DAY_NAMES,
  describeInterval,
  describeNextChange,
  formatShopDate,
  nextChange,
  shopNow,
  todayStatus,
  uniformHours,
  WEEK_ORDER,
} from "@/lib/hours";
import { aboutPath, formatPrice, menuItemPath, menuPath, newsPath, pick, ui, type Lang } from "@/lib/i18n";
import { mediaDefaultSrc, mediaSrcSet, PHONE_FULL_WIDTH, type MediaImage } from "@/lib/media";
import { getMainBranch, type PublicBranch } from "@/server/dal/branch";
import { getBehind, getBowl, type PublicBehind, type PublicBowl } from "@/server/dal/home";
import { getSignatureItems, type PublicMenuItem } from "@/server/dal/menu";
import { getHomePosts, type PublicPost } from "@/server/dal/posts";
import { getHeroImages, getSiteSetting, paragraphs, type HeroImage, type PublicSiteSetting } from "@/server/dal/site";
import { BowlGame } from "./BowlGame";
import { CampusCarousel } from "./CampusCarousel";
import { ShopClock } from "../ShopClock";
import { SwipeStrip } from "../SwipeStrip";
import { ArrowRightIcon, BowlMotif, ChatIcon, ClockIcon, HerbMotif, Ornament, PhoneIcon, PinIcon, StarAniseMotif } from "../icons";
import { MenuImage } from "../MenuImage";
import { PostCard } from "../news/PostCard";
import { PaperSheet, TableSurface } from "../TablePage";

const container = "mx-auto max-w-6xl px-4 md:px-6";
const eyebrow = "text-xs font-semibold uppercase tracking-[0.1em] md:tracking-[0.18em]";

/** Nội dung mặc định khi chưa có SiteSetting (chưa seed). */
const FALLBACK: Record<Lang, { title: string; text: string; storyTitle: string }> = {
  vi: { title: "Phở Tài Hy", text: ui.vi.tagline, storyTitle: "Câu chuyện của quán" },
  en: { title: "Phở Tài Hy", text: ui.en.tagline, storyTitle: "Our story" },
};

/**
 * Landing page (trang chủ vi/en): mở đầu · món nên thử · câu chuyện · ghé quán.
 * Mọi nội dung lấy từ DB (CMS) – không có số liệu "tiếp thị" viết cứng.
 * Phần mở đầu chỉ dùng SiteSetting (có cache) → nằm sẵn trong khung tĩnh, ảnh hero (LCP) hiện cùng khung trang.
 * Mọi phần dùng dữ liệu có cache đều nằm sẵn trong HTML, không bọc Suspense (khối lớn trong Suspense bị ẩn chờ JS).
 * Chỉ Tin tức và giờ mở cửa hôm nay (tính theo lúc khách xem, không theo lúc build) là khối Suspense riêng.
 */
export function HomeView({ lang }: { lang: Lang }) {
  return (
    <>
      <Hero lang={lang} />
      <HomeSections lang={lang} />
    </>
  );
}

async function HomeSections({ lang }: { lang: Lang }) {
  const [site, branch, items, bowl, behind] = await Promise.all([
    getSiteSetting(),
    getMainBranch(),
    getSignatureItems(6),
    getBowl(),
    getBehind(),
  ]);
  // Phần dưới ảnh mở đầu = "mặt bàn" (như các trang khác): Món nên thử, Câu chuyện (kem đậm), Tin tức mỗi phần một tờ giấy,
  // Ghé quán đặt thẳng trên bàn (chữ sáng) liền xuống chân trang tối.
  return (
    <>
      {branch && <TodayBand lang={lang} branch={branch} />}
      <TableSurface>
        <div className="space-y-6 pt-6 md:space-y-10 md:pt-12">
          {/* Giải phẫu tô phở thay "Món nên thử" (danh sách món đã có ở trang Thực đơn); CMS chưa cấu hình → giữ danh sách cũ. */}
          {bowl ? (
            <BowlSection lang={lang} bowl={bowl} />
          ) : (
            items.length > 0 && (
              <PaperSheet>
                <SignatureDishes lang={lang} items={items} />
              </PaperSheet>
            )
          )}
          {/* Đằng sau mỗi tô phở thay đoạn Câu chuyện dài (đã có ở trang Giới thiệu); chưa có khoảnh khắc nào → giữ Câu chuyện. */}
          {behind ? (
            <PaperSheet tone="deep">
              <Behind lang={lang} behind={behind} />
            </PaperSheet>
          ) : (
            site && (
              <PaperSheet tone="deep">
                <Story lang={lang} site={site} />
              </PaperSheet>
            )
          )}
          <Suspense fallback={null}>
            <LatestPosts lang={lang} />
          </Suspense>
        </div>
        {branch && <Visit lang={lang} branch={branch} reviewUrl={site?.googleReviewUrl ?? null} />}
      </TableSurface>
    </>
  );
}

/**
 * Mở đầu. Không dùng gradient.
 * - Di động: ảnh trang chủ khung 16:10 **không phủ** ở trên, khối chữ nền mực đặc bên dưới,
 *   kèm dòng trạng thái mở cửa + địa chỉ (thay cho dải đỏ – dải đỏ chỉ hiện từ `md`).
 * - Desktop: cùng một `<img>` chuyển sang tràn viền + lớp mực phẳng (không tải ảnh 2 lần).
 * - Chưa có ảnh: nền đỏ biển hiệu + hoạ tiết tô phở.
 * - Chỉ một ảnh đứng yên (không tự chuyển – khách chưa đọc xong tiêu đề đã đổi ảnh); các ảnh khuôn viên thêm
 *   nằm trong dải vuốt ngang ngay dưới khối mở đầu (`CampusStrip`, CSS scroll-snap, không JS).
 */
async function Hero({ lang }: { lang: Lang }) {
  const [site, images] = await Promise.all([getSiteSetting(), getHeroImages()]);
  const t = ui[lang];
  const title = site ? pick(site.heroTitleVi, site.heroTitleEn, lang) : FALLBACK[lang].title;
  const text = site ? pick(site.heroTextVi, site.heroTextEn, lang) : FALLBACK[lang].text;
  // Ảnh lớn trước, rồi ảnh khuôn viên thêm (dải vuốt ngang bên dưới).
  const [image = null, ...campus] = images;

  return (
    <>
    <section
      data-hero={image ? "image" : "brand"}
      className={`relative isolate overflow-hidden text-paper ${image ? "bg-ink" : "pattern-anise bg-brand"}`}
    >
      {image ? (
        <>
          <HeroImage image={image} alt={title} lang={lang} />
          <div aria-hidden="true" className="absolute inset-0 -z-10 hidden bg-ink/45 md:block" />
        </>
      ) : (
        <BowlMotif className="steam-rise pointer-events-none absolute -right-10 bottom-0 -z-10 w-[18rem] text-paper/15 md:right-8 md:w-[30rem]" />
      )}
      <div
        className={`${container} relative flex flex-col justify-end md:min-h-[38rem] md:py-20 ${
          image ? "py-7" : "min-h-[26rem] py-10"
        }`}
      >
        <div className="max-w-2xl">
          <p className="mb-5 hidden items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-brass-light md:flex">
            <span aria-hidden="true" className="h-px w-8 bg-brass-light/70" />
            {t.siteName}
            {site?.establishedYear ? ` · ${t.since} ${site.establishedYear}` : ` · ${t.tagline}`}
          </p>
          <div className="mb-5 md:hidden">
            <Suspense fallback={<HeroStatusFallback />}>
              <HeroStatus lang={lang} />
            </Suspense>
          </div>
          <h1 className="font-display text-[2.25rem] font-medium leading-[1.06] tracking-tight md:text-7xl md:leading-[1.04]">
            {title}
          </h1>
          <p className="mt-4 max-w-xl leading-relaxed text-paper/85 md:mt-6 md:text-lg">{text}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-4 md:mt-9">
            <Link
              href={menuPath(lang)}
              className={`inline-flex items-center gap-2 rounded-sm px-6 py-3.5 font-medium transition-colors ${
                image ? "bg-brand text-paper hover:bg-brand-dark" : "bg-paper text-brand hover:bg-paper-deep"
              }`}
            >
              {t.viewMenu}
              <ArrowRightIcon width={18} height={18} />
            </Link>
            {/* Di động đã có nút Chỉ đường ở thanh dưới → link này chỉ hiện từ md. */}
            <Suspense fallback={null}>
              <HeroDirections lang={lang} />
            </Suspense>
          </div>
        </div>
      </div>
    </section>
    {campus.length > 0 && <CampusStrip images={campus} lang={lang} />}
    </>
  );
}

/** Ảnh khuôn viên quán (ảnh thêm trong CMS): thanh trượt tự chuyển + nút ‹ › + chú thích – xem CampusCarousel. */
function CampusStrip({ images, lang }: { images: HeroImage[]; lang: Lang }) {
  const t = ui[lang];
  return (
    <div className="border-t border-paper/10 bg-ink py-5 md:py-8">
      <div className={container}>
        <p className={`${eyebrow} mb-3 text-brass-light`}>{t.campusPhotos}</p>
      </div>
      <CampusCarousel
        label={t.campusPhotos}
        prevLabel={t.prevPhoto}
        nextLabel={t.nextPhoto}
        slides={images.map((image) => {
          const caption = image.captionVi ? pick(image.captionVi, image.captionEn, lang) : null;
          return {
            src: mediaDefaultSrc(image),
            srcSet: mediaSrcSet(image),
            alt: caption || pick(image.altVi, image.altEn, lang) || t.campusPhotos,
            width: image.width,
            height: image.height,
            caption,
          };
        })}
      />
    </div>
  );
}

function HeroImage({ image, alt, lang }: { image: MediaImage; alt: string; lang: Lang }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- ảnh đã nén sẵn nhiều cỡ bằng sharp, phục vụ qua /media
    <img
      src={mediaDefaultSrc(image)}
      srcSet={mediaSrcSet(image)}
      sizes={`(min-width: 768px) 100vw, ${PHONE_FULL_WIDTH}`}
      alt={pick(image.altVi, image.altEn, lang) || alt}
      width={image.width}
      height={image.height}
      fetchPriority="high"
      className="block aspect-[16/10] w-full object-cover md:absolute md:inset-0 md:-z-20 md:aspect-auto md:h-full"
    />
  );
}

/** Dòng trạng thái trong hero (di động): "● Đang mở · đến 10:00 tối" + địa chỉ. Tính lúc request. */
async function HeroStatus({ lang }: { lang: Lang }) {
  await connection(); // giờ mở cửa / ngày hôm nay tính theo lúc khách xem, không theo lúc build
  const branch = await getMainBranch();
  if (!branch) return null;
  const change = nextChange(branch.openingHours, branch.specialHours);
  return (
    <div className="space-y-1.5 text-sm">
      <p className="flex items-center gap-2 font-semibold">
        <span
          aria-hidden="true"
          className={`h-2 w-2 shrink-0 rounded-full ${change.isOpen ? "bg-[#9fd49a]" : "bg-paper/45"}`}
        />
        {describeNextChange(change, lang)}
      </p>
      <p className="flex items-start gap-2 text-paper/75">
        <PinIcon width={14} height={14} className="mt-0.5 shrink-0" />
        {branch.address}
      </p>
    </div>
  );
}

/** Giữ chỗ khoảng 2 dòng để chữ bên dưới không nhảy khi trạng thái tới. */
function HeroStatusFallback() {
  return <div aria-hidden="true" className="h-[2.85rem]" />;
}

async function HeroDirections({ lang }: { lang: Lang }) {
  const branch = await getMainBranch();
  if (!branch) return null;
  return (
    <a
      href={directionsUrl(branch)}
      target="_blank"
      rel="noopener noreferrer"
      className="hidden items-center gap-2 font-medium text-paper underline decoration-paper/40 decoration-1 underline-offset-[6px] hover:decoration-paper md:inline-flex"
    >
      <PinIcon width={18} height={18} />
      {ui[lang].directions}
    </a>
  );
}

/** Dải đỏ biển hiệu ngay dưới phần mở đầu: giờ hôm nay + trạng thái · địa chỉ · gọi / Zalo. */
function TodayBand({ lang, branch }: { lang: Lang; branch: PublicBranch }) {
  const t = ui[lang];
  const pill =
    "inline-flex items-center gap-2 rounded-sm border border-paper/35 px-4 py-2 text-sm font-medium transition-colors hover:border-paper hover:bg-paper/10";
  return (
    <section aria-label={t.openingHours} className="pattern-anise hidden bg-brand text-paper md:block">
      <div className={`${container} flex flex-col gap-5 py-6 md:flex-row md:items-center md:justify-between md:gap-10`}>
        <dl className="grid gap-4 text-sm sm:grid-cols-2 sm:gap-10">
          <div className="flex gap-3">
            <ClockIcon className="mt-0.5 shrink-0 text-brass-light" />
            <div>
              <dt className="text-xs uppercase tracking-[0.16em] text-paper/70">{t.today}</dt>
              <dd className="mt-0.5 font-medium">
                <Suspense fallback={<span aria-hidden="true">&nbsp;</span>}>
                  <TodayHours lang={lang} branch={branch} />
                </Suspense>
              </dd>
            </div>
          </div>
          <div className="flex gap-3">
            <PinIcon className="mt-0.5 shrink-0 text-brass-light" />
            <div>
              <dt className="text-xs uppercase tracking-[0.16em] text-paper/70">{t.address}</dt>
              <dd className="mt-0.5 font-medium">{branch.address}</dd>
            </div>
          </div>
        </dl>
        <div className="hidden shrink-0 gap-3 md:flex">
          <a href={`tel:${phoneDigits(branch.phone)}`} className={pill}>
            <PhoneIcon width={16} height={16} />
            {formatPhone(branch.phone)}
          </a>
          <a href={zaloUrl(branch.zaloPhone ?? branch.phone)} target="_blank" rel="noopener noreferrer" className={pill}>
            <ChatIcon width={16} height={16} />
            Zalo
          </a>
        </div>
      </div>
    </section>
  );
}

function SectionHeading({ id, kicker, title, action }: { id: string; kicker: string; title: string; action?: ReactNode }) {
  return (
    <div className="reveal mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-12">
      <div>
        <p className={`${eyebrow} text-brass-ink mb-3 flex items-center gap-3`}>
          <span aria-hidden="true" className="h-px w-8 bg-brass/60" />
          {kicker}
        </p>
        <h2 id={id} className="font-display text-4xl font-medium tracking-tight text-ink md:text-5xl">
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

/**
 * Món nên thử – một luật cho mọi khổ màn hình:
 * - Di động: danh sách gọn, thumbnail vuông bên trái (món chưa có ảnh → ô hoa hồi), tên + giá, mô tả 1 dòng.
 * - Desktop: **đa số món có ảnh** (≥ 3 món và hơn một nửa có ảnh) → lưới thẻ ảnh 4:3; ngược lại → kiểu
 *   thực đơn in 2 cột (khung viền đôi, đường chấm) vẫn kèm thumbnail. Món thiếu ảnh luôn dùng ô hoa hồi.
 * Mỗi món chỉ có MỘT `<img>` (đổi kích thước bằng CSS, `sizes` theo khổ) → không tải ảnh 2 lần.
 */
function SignatureDishes({ lang, items }: { lang: Lang; items: PublicMenuItem[] }) {
  const t = ui[lang];
  const photoCount = items.filter((item) => item.image).length;
  const grid = items.length >= 3 && photoCount * 2 > items.length;
  const action = (
    <Link
      href={menuPath(lang)}
      className="hidden min-h-11 items-center gap-2 font-medium text-brand underline-offset-[6px] hover:underline md:inline-flex"
    >
      {t.viewFullMenu}
      <ArrowRightIcon width={18} height={18} />
    </Link>
  );

  const list = (
    <ul
      className={
        grid
          ? "grid gap-3.5 md:grid-cols-2 md:gap-x-8 md:gap-y-10 lg:grid-cols-3"
          : "grid gap-3.5 md:grid-cols-2 md:gap-x-16 md:gap-y-8"
      }
    >
      {items.map((item) => (
        <DishRow key={item.id} item={item} lang={lang} grid={grid} />
      ))}
    </ul>
  );

  return (
    // Nằm trong tờ giấy (PaperSheet lo lề + cắt hoạ tiết tràn) → không tự đặt khung / overflow.
    <section aria-labelledby="signature">
      <StarAniseMotif className="pointer-events-none absolute -right-24 -top-20 w-60 text-brass/15 md:-right-20 md:-top-24 md:w-96" />
      <HerbMotif className="pointer-events-none absolute -bottom-6 -left-10 hidden w-56 text-[#4f6b3a]/20 md:block" />
      <div className="relative">
        <SectionHeading id="signature" kicker={t.printedMenu} title={t.signatureDishes} action={action} />
        {grid ? (
          list
        ) : (
          // Desktop: khung giấy viền đôi nổi (cùng kiểu danh mục không ảnh ở trang Thực đơn).
          <div className="md:rounded-lg md:bg-white/85 md:p-1.5 md:shadow-card md:ring-1 md:ring-line">
            <div className="md:rounded-md md:border md:border-line md:px-12 md:py-12">
              <div className="mb-6 flex justify-center text-brass md:mb-8">
                <Ornament />
              </div>
              {list}
            </div>
          </div>
        )}
        {/* Điện thoại: nút to rộng hết màn ở cuối khối, trong tầm ngón cái. */}
        <Link
          href={menuPath(lang)}
          className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-sm bg-brand px-6 font-medium text-paper shadow-card transition-colors hover:bg-brand-dark active:bg-brand-dark md:hidden"
        >
          {t.viewFullMenu}
          <ArrowRightIcon width={18} height={18} />
        </Link>
      </div>
    </section>
  );
}

function DishRow({ item, lang, grid }: { item: PublicMenuItem; lang: Lang; grid: boolean }) {
  const name = pick(item.nameVi, item.nameEn, lang);
  const description = pick(item.descriptionVi, item.descriptionEn, lang);
  const frame = `aspect-square w-full ${grid ? "md:aspect-[4/3]" : ""}`;
  // Điện thoại: thẻ trắng [ảnh 88px | tên · giá · mô tả]. Desktop lưới: thẻ ảnh trên, rê chuột nhấc lên + ảnh phóng nhẹ.
  // Desktop thực đơn in: bỏ nền/bóng thẻ (đã nằm trong khung viền đôi).
  const card = grid
    ? "md:flex-col md:gap-0 md:overflow-hidden md:p-0 md:hover:-translate-y-1 md:hover:shadow-lift"
    : "md:bg-transparent md:p-0 md:shadow-none md:ring-0";
  return (
    <li
      className={`reveal group relative flex gap-4 rounded-lg bg-white p-3 shadow-card ring-1 ring-ink/5 transition-[translate,scale,box-shadow] duration-200 has-[a:active]:scale-[0.985] ${card}`}
    >
      <div className={`w-[5.5rem] shrink-0 overflow-hidden rounded-md sm:w-24 ${grid ? "md:w-full md:rounded-none" : "md:w-[4.5rem]"}`}>
        {item.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- ảnh đã nén sẵn nhiều cỡ bằng sharp, phục vụ qua /media
          <img
            src={mediaDefaultSrc(item.image)}
            srcSet={mediaSrcSet(item.image)}
            sizes={grid ? "(min-width: 1024px) 360px, (min-width: 768px) 50vw, 96px" : "96px"}
            alt={pick(item.image.altVi, item.image.altEn, lang) || name}
            width={item.image.width}
            height={item.image.height}
            loading="lazy"
            className={`${frame} bg-paper-deep object-cover ${grid ? "md:transition-[scale] md:duration-500 md:group-hover:scale-105" : ""}`}
          />
        ) : (
          <div aria-hidden="true" className={`${frame} flex items-center justify-center bg-paper-deep`}>
            <StarAniseMotif className={`w-9 text-brass/45 ${grid ? "md:w-20" : ""}`} />
          </div>
        )}
      </div>
      <div className={`min-w-0 flex-1 self-center md:self-auto ${grid ? "md:p-5" : ""}`}>
        <div className="flex items-baseline gap-3">
          <h3 className="line-clamp-2 font-display text-lg font-medium leading-snug text-ink md:text-2xl">
            <Link
              href={menuItemPath(lang, item.slug)}
              className="after:absolute after:inset-0 group-hover:underline group-hover:underline-offset-4"
            >
              {name}
            </Link>
          </h3>
          <span
            aria-hidden="true"
            className={`mb-1.5 flex-1 border-b border-dotted border-ink/30 ${grid ? "hidden" : "hidden md:block"}`}
          />
          <p className="ml-auto shrink-0 font-semibold tabular-nums text-brand">{formatPrice(item.price, lang, item.priceMax)}</p>
        </div>
        {description && (
          <p className="mt-1 line-clamp-1 text-sm text-ink-soft md:mt-1.5 md:line-clamp-2 md:text-base">{description}</p>
        )}
      </div>
    </li>
  );
}

/**
 * Giải phẫu tô phở (bước 47): đặt thẳng trên "mặt bàn" tối (ảnh tô chụp trên nền tối hoà vào bàn), chữ sáng.
 * Chữ / món tính sẵn ở server theo ngôn ngữ, trò chơi (BowlGame) chỉ nhận dữ liệu thuần.
 */
function BowlSection({ lang, bowl }: { lang: Lang; bowl: PublicBowl }) {
  const t = ui[lang];
  const title = bowl.titleVi ? pick(bowl.titleVi, bowl.titleEn, lang) : t.bowlTitle;
  const intro = bowl.introVi ? pick(bowl.introVi, bowl.introEn, lang) : t.bowlIntro;
  const link = (item: { slug: string; nameVi: string; nameEn: string | null; price: number; priceMax: number | null }) => ({
    href: menuItemPath(lang, item.slug),
    name: pick(item.nameVi, item.nameEn, lang),
    price: formatPrice(item.price, lang, item.priceMax),
  });
  return (
    <section aria-labelledby="bowl-title" className="px-2 pt-4 text-paper sm:px-0 md:pt-6">
      <div className="reveal mx-auto max-w-3xl">
        <p className={`${eyebrow} mb-3 flex items-center gap-3 text-brass-light`}>
          <span aria-hidden="true" className="h-px w-8 bg-brass-light/60" />
          {t.bowlKicker}
        </p>
        <h2 id="bowl-title" className="font-display text-4xl font-medium tracking-tight md:text-5xl">
          {title}
        </h2>
        <p className="mt-3 max-w-xl leading-relaxed text-paper/75 md:text-lg">{intro}</p>
        <div className="mt-6">
          <BowlGame
            image={{
              src: mediaDefaultSrc(bowl.image),
              srcSet: mediaSrcSet(bowl.image),
              width: bowl.image.width,
              height: bowl.image.height,
              alt: pick(bowl.image.altVi, bowl.image.altEn, lang) || title,
            }}
            sizes="(min-width: 768px) 768px, 100vw"
            parts={bowl.parts.map((part) => ({
              id: part.id,
              x: part.x,
              y: part.y,
              name: pick(part.nameVi, part.nameEn, lang),
              fact: pick(part.factVi, part.factEn, lang),
              item: part.item ? { ...link(part.item), soldOut: !part.item.isAvailable } : null,
            }))}
            finale={bowl.finale ? link(bowl.finale) : null}
            menuHref={menuPath(lang)}
            labels={{
              progress: t.bowlProgress,
              part: t.bowlPart,
              next: t.bowlNext,
              prev: t.bowlPrev,
              overview: t.bowlOverview,
              foundIn: t.bowlFoundIn,
              allFound: t.bowlAllFound,
              pour: t.bowlPour,
              readyTitle: t.bowlReadyTitle,
              readyText: t.bowlReadyText,
              viewDish: t.bowlViewDish,
              viewMenu: t.viewFullMenu,
              replay: t.bowlReplay,
              soldOut: t.soldOutToday,
              hint: t.bowlHint,
            }}
          />
        </div>
      </div>
    </section>
  );
}

/** Tin tức đọc lúc request (hẹn giờ đăng, khuyến mãi hết hạn); nằm dưới nội dung tĩnh để không đẩy trang. */
async function LatestPosts({ lang }: { lang: Lang }) {
  const posts = await getHomePosts();
  // Khuyến mãi đang chạy ưu tiên trước, rồi tin mới – tối đa 3 thẻ.
  const highlights = [...posts.offers, ...posts.news].slice(0, 3);
  if (highlights.length === 0) return null;
  return (
    <PaperSheet>
      <NewsHighlights lang={lang} posts={highlights} />
    </PaperSheet>
  );
}

function NewsHighlights({ lang, posts }: { lang: Lang; posts: PublicPost[] }) {
  const t = ui[lang];
  const today = shopNow().date;
  const action = (
    <Link
      href={newsPath(lang)}
      className="inline-flex min-h-11 items-center gap-2 font-medium text-brand underline-offset-[6px] hover:underline"
    >
      {t.allNews}
      <ArrowRightIcon width={18} height={18} />
    </Link>
  );
  return (
    <section className="relative mt-12 border-t border-line pt-12 first:mt-0 first:border-t-0 first:pt-0 md:mt-16 md:pt-16" aria-labelledby="home-news">
      <SectionHeading id="home-news" kicker={t.news} title={t.newsAndOffers} action={action} />
      {/* Điện thoại: dải vuốt ngang (cao ~1 màn hình thay vì 3 thẻ chồng nhau); từ sm: lưới như cũ. */}
      <SwipeStrip label={t.newsAndOffers} prevLabel={t.prevItem} nextLabel={t.nextItem}>
        {posts.map((post) => (
          <li key={post.id} className="flex [&>*]:w-full">
            <PostCard post={post} lang={lang} today={today} tone={post.type === "PROMOTION" ? "offer" : "light"} />
          </li>
        ))}
      </SwipeStrip>
    </section>
  );
}

/**
 * Đằng sau mỗi tô phở (bước 47): dòng thời gian dọc – đường kẻ đồng "chạy" theo cuộn (`.behind-line`, CSS theo vị trí
 * cuộn), mỗi khoảnh khắc hiện dần (`.reveal`). Từ md: ảnh và chữ so le hai bên. Khoảnh khắc chưa có ảnh → ô hoạ tiết.
 */
function Behind({ lang, behind }: { lang: Lang; behind: PublicBehind }) {
  const t = ui[lang];
  const title = behind.titleVi ? pick(behind.titleVi, behind.titleEn, lang) : t.behindTitle;
  const motifs = [BowlMotif, HerbMotif, StarAniseMotif];
  return (
    <section aria-labelledby="behind-title">
      <HerbMotif className="pointer-events-none absolute -right-8 -top-8 w-48 rotate-90 text-[#4f6b3a]/20 md:w-64" />
      <div className="relative">
        <SectionHeading id="behind-title" kicker={t.behindKicker} title={title} />
        <div className="behind-timeline relative">
          <span aria-hidden="true" className="absolute bottom-2 left-[0.6875rem] top-2 w-px bg-brass/25 md:left-1/2">
            <span className="behind-line absolute inset-0 bg-brass" />
          </span>
          <ol className="relative space-y-10 md:space-y-16">
          {behind.moments.map((moment, index) => {
            const time = moment.timeVi ? pick(moment.timeVi, moment.timeEn, lang) : null;
            const Motif = motifs[index % motifs.length];
            const flip = index % 2 === 1;
            return (
              <li key={moment.id} className="relative pl-10 md:grid md:grid-cols-2 md:items-center md:gap-16 md:pl-0">
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1 flex size-6 items-center justify-center rounded-full bg-paper-deep ring-2 ring-brass md:left-1/2 md:top-1/2 md:-ml-3 md:-mt-3"
                >
                  <span className="size-2 rounded-full bg-brand" />
                </span>
                <div className={`reveal ${flip ? "md:order-2" : ""}`}>
                  {moment.image ? (
                    <div className="rounded-sm bg-white p-1.5 shadow-lift ring-1 ring-ink/5 md:p-2">
                      <MenuImage
                        image={moment.image}
                        fallbackAlt={pick(moment.titleVi, moment.titleEn, lang)}
                        lang={lang}
                        sizes={`(min-width: 768px) 40vw, ${PHONE_FULL_WIDTH}`}
                        className="aspect-[4/3]! rounded-[2px]"
                      />
                    </div>
                  ) : (
                    // Chưa có ảnh: điện thoại bỏ hẳn ô hoạ tiết cho gọn (chấm trên dòng thời gian đã đủ); máy tính giữ để hai cột cân.
                    <div aria-hidden="true" className="hidden aspect-[4/3] items-center justify-center rounded-sm bg-paper/70 ring-1 ring-brass/20 md:flex">
                      <Motif className="w-24 text-brass/45 md:w-32" />
                    </div>
                  )}
                </div>
                <div className={`reveal md:mt-0 ${moment.image ? "mt-4" : ""} ${flip ? "md:order-1 md:text-right" : ""}`}>
                  {time && <p className={`${eyebrow} text-brand`}>{time}</p>}
                  <h3 className="mt-1 font-display text-2xl font-medium leading-snug text-ink md:text-3xl">
                    {pick(moment.titleVi, moment.titleEn, lang)}
                  </h3>
                  <p className="mt-2 text-lg leading-relaxed text-ink-soft">{pick(moment.textVi, moment.textEn, lang)}</p>
                </div>
              </li>
            );
          })}
          </ol>
        </div>
        <div className="mt-10 text-center md:mt-14">
          <Link
            href={aboutPath(lang)}
            className="inline-flex min-h-11 items-center gap-2 font-medium text-brand underline-offset-[6px] hover:underline"
          >
            {t.readOurStory}
            <ArrowRightIcon width={18} height={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}

function Story({ lang, site }: { lang: Lang; site: PublicSiteSetting }) {
  const t = ui[lang];
  const title = pick(site.storyTitleVi, site.storyTitleEn, lang);
  const story = paragraphs(pick(site.storyVi, site.storyEn, lang));
  const [lede, ...rest] = story;

  return (
    // Nằm trong tờ giấy kem đậm (PaperSheet tone="deep") – nền + lề do tờ giấy lo.
    <section aria-labelledby="story-title">
      <HerbMotif className="pointer-events-none absolute -right-8 -top-8 w-48 rotate-90 text-[#4f6b3a]/20 md:w-64" />
      <div className="relative grid items-center gap-10 md:grid-cols-12 md:gap-16 md:py-4">
        {site.storyImage ? (
          <div className="reveal md:col-span-5">
            {/* Tấm ảnh in: viền trắng dày + bóng ấm; từ md nghiêng nhẹ như ảnh dán trên bàn. */}
            <div className="rounded-sm bg-white p-2 shadow-lift ring-1 ring-ink/5 md:-rotate-2 md:p-3">
              <MenuImage image={site.storyImage} fallbackAlt={title} lang={lang} sizes={`(min-width: 768px) 40vw, ${PHONE_FULL_WIDTH}`} className="aspect-[4/5]! rounded-[2px]" />
            </div>
          </div>
        ) : (
          <div aria-hidden="true" className="hidden md:col-span-4 md:flex md:justify-center">
            <div className="flex aspect-square w-72 items-center justify-center rounded-full border border-brand/25 bg-paper/60">
              <BowlMotif className="steam-rise w-48 text-brand" />
            </div>
          </div>
        )}
        <div className={`reveal ${site.storyImage ? "md:col-span-7" : "md:col-span-8"}`}>
          {!site.storyImage && <BowlMotif aria-hidden="true" className="steam-rise mb-4 w-14 text-brand md:hidden" />}
          <p className={`${eyebrow} text-brass-ink mb-3`}>
            {t.about}
            {site.establishedYear ? ` · ${t.since} ${site.establishedYear}` : ""}
          </p>
          <h2 id="story-title" className="font-display text-4xl font-medium tracking-tight text-ink md:text-5xl">
            {title}
          </h2>
          {lede && (
            // Câu mở đầu = trích dẫn: dấu ngoặc kép lớn màu đồng thau.
            <blockquote className="mt-6">
              <span aria-hidden="true" className="-mb-7 block font-display text-7xl leading-none text-brass/55 md:-mb-8 md:text-8xl">
                &ldquo;
              </span>
              <p className="font-display text-2xl leading-snug text-ink md:text-[1.75rem]">{lede}</p>
            </blockquote>
          )}
          {rest[0] && <p className="mt-5 text-lg leading-relaxed text-ink-soft">{rest[0]}</p>}
          <Link
            href={aboutPath(lang)}
            className="mt-6 inline-flex min-h-11 items-center gap-2 font-medium text-brand underline-offset-[6px] hover:underline"
          >
            {t.readOurStory}
            <ArrowRightIcon width={18} height={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}

function Visit({ lang, branch, reviewUrl }: { lang: Lang; branch: PublicBranch; reviewUrl: string | null }) {
  const t = ui[lang];
  const note = branch.hoursNoteVi ? pick(branch.hoursNoteVi, branch.hoursNoteEn, lang) : null;
  const everyDay = uniformHours(branch.openingHours);
  const outline =
    "items-center gap-2 rounded-sm border border-paper/30 px-5 py-3 font-medium text-paper transition-colors hover:border-paper";

  return (
    // Đặt thẳng trên "mặt bàn" (TableSurface) – không nền riêng, chữ sáng sẵn hợp nền tối.
    <section id="ghe-quan" className="text-paper" aria-labelledby="visit-title">
      <div className="grid gap-10 px-2 pt-14 sm:px-0 md:grid-cols-12 md:gap-12 md:pt-24">
        <div className="reveal md:col-span-5">
          <Ornament className="mb-6 text-brass" />
          <p className={`${eyebrow} text-brass-light mb-3`}>{t.visitUs}</p>
          <h2 id="visit-title" className="font-display text-4xl font-medium leading-tight tracking-tight md:text-5xl">
            {branch.address}
          </h2>
          <p className="mt-2">
            <a href={`tel:${phoneDigits(branch.phone)}`} className="inline-flex min-h-11 items-center text-lg text-paper/80 hover:text-paper">
              {formatPhone(branch.phone)}
            </a>
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={directionsUrl(branch)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center gap-2 rounded-sm bg-paper px-5 py-3 font-medium text-ink shadow-card transition-[background-color,scale] hover:bg-paper-deep active:scale-[0.97]"
            >
              <PinIcon width={18} height={18} />
              {t.directions}
            </a>
            {/* Gọi / Zalo: di động đã có ở thanh dưới → chỉ hiện từ md. */}
            <a href={`tel:${phoneDigits(branch.phone)}`} className={`${outline} hidden md:inline-flex`}>
              <PhoneIcon width={18} height={18} />
              {t.callNow}
            </a>
            <a href={zaloUrl(branch.zaloPhone ?? branch.phone)} target="_blank" rel="noopener noreferrer" className={`${outline} hidden md:inline-flex`}>
              <ChatIcon width={18} height={18} />
              Zalo
            </a>
          </div>
          {/* Đánh giá thật trên Google giúp quán lên cao trên Google Maps – chỉ hiện khi CMS có link (bước 47). */}
          {reviewUrl && (
            <a
              href={reviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex min-h-11 items-center gap-2 font-medium text-brass-light underline decoration-brass-light/40 underline-offset-[6px] hover:decoration-brass-light"
            >
              <StarIcon />
              {t.reviewOnGoogle}
            </a>
          )}
        </div>

        {/* Bảng giờ trong khung sáng mờ; dòng hôm nay nền đỏ biển hiệu. */}
        <div className="reveal rounded-lg bg-paper/[0.04] p-4 ring-1 ring-paper/10 md:col-span-6 md:col-start-7 md:p-6">
          <div className="flex items-center justify-between border-b border-paper/15 px-3 pb-3">
            <h3 className="font-display text-2xl">{t.openingHours}</h3>
            <Suspense fallback={null}>
              <OpenPill lang={lang} branch={branch} />
            </Suspense>
          </div>
          {everyDay ? (
            // Cả tuần cùng giờ → một dòng gọn + dòng "sống" theo giờ hiện tại (thay 7 dòng giống hệt nhau).
            <div className="px-3 pt-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brass-light">{t.openEveryDay}</p>
              <p className="mt-1 font-display text-3xl tabular-nums md:text-4xl">{describeInterval(everyDay, lang)}</p>
              <ShopClock
                weekly={branch.openingHours}
                special={branch.specialHours}
                lang={lang}
                className="mt-3 text-sm text-paper/75"
              />
            </div>
          ) : (
            <table className="mt-2 w-full border-separate border-spacing-y-1 text-left">
              <tbody>
                <Suspense fallback={<WeekRows lang={lang} branch={branch} today={null} />}>
                  <LiveWeekRows lang={lang} branch={branch} />
                </Suspense>
              </tbody>
            </table>
          )}
          {note && <p className="mt-4 whitespace-pre-line px-3 text-sm text-paper/60">{note}</p>}
          <Suspense fallback={null}>
            <UpcomingChanges lang={lang} branch={branch} />
          </Suspense>
        </div>
      </div>
    </section>
  );
}

function StarIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="currentColor">
      <path d="M10 1.8l2.5 5.2 5.7.8-4.1 4 1 5.7L10 14.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z" />
    </svg>
  );
}

type LiveProps = { lang: Lang; branch: PublicBranch };

/** Trạng thái theo lúc khách xem, không theo lúc build. */
async function liveStatus(branch: PublicBranch) {
  await connection();
  return todayStatus(branch.openingHours, branch.specialHours);
}

async function TodayHours({ lang, branch }: LiveProps) {
  const t = ui[lang];
  const status = await liveStatus(branch);
  return (
    <>
      <span className="tabular-nums">{describeInterval(status.today, lang)}</span>
      <span className="ml-2 inline-flex items-center gap-1.5 text-paper/85">
        <span
          aria-hidden="true"
          className={`h-2 w-2 rounded-full ${status.isOpen ? "bg-[#9fd49a]" : "bg-paper/45"}`}
        />
        {status.isOpen ? t.openNow : t.closedNow}
      </span>
    </>
  );
}

async function OpenPill({ lang, branch }: LiveProps) {
  const t = ui[lang];
  const status = await liveStatus(branch);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        status.isOpen ? "bg-[#b9d8b0]/15 text-[#b9d8b0]" : "bg-paper/10 text-paper/70"
      }`}
    >
      <span aria-hidden="true" className={`size-1.5 rounded-full ${status.isOpen ? "bg-[#b9d8b0]" : "bg-paper/50"}`} />
      {status.isOpen ? t.openNow : t.closedNow}
    </span>
  );
}

async function LiveWeekRows({ lang, branch }: LiveProps) {
  const { dayOfWeek } = await liveStatus(branch);
  return <WeekRows lang={lang} branch={branch} today={dayOfWeek} />;
}

/** Bảy dòng giờ tuần; `today` = null → chưa tô dòng hôm nay (bản nằm sẵn trong HTML). */
function WeekRows({ lang, branch, today }: LiveProps & { today: number | null }) {
  const t = ui[lang];
  return (
    <>
      {WEEK_ORDER.map((d) => {
        const day = branch.openingHours.find((h) => h.dayOfWeek === d);
        const isToday = d === today;
        const interval = !day || day.isClosed ? null : { opens: day.opensMinute, closes: day.closesMinute };
        return (
          <tr key={d} aria-current={isToday ? "date" : undefined} className={isToday ? "text-paper" : "text-paper/70"}>
            <th
              scope="row"
              className={`rounded-l-md px-3 py-2.5 ${isToday ? "bg-brand font-semibold" : "font-normal"}`}
            >
              {DAY_NAMES[lang][d]}
              {isToday && <span className="ml-2 text-xs uppercase tracking-wider text-brass-light">{t.today}</span>}
            </th>
            <td className={`whitespace-nowrap rounded-r-md px-3 py-2.5 text-right tabular-nums ${isToday ? "bg-brand font-semibold" : ""}`}>
              {describeInterval(interval, lang)}
            </td>
          </tr>
        );
      })}
    </>
  );
}

async function UpcomingChanges({ lang, branch }: LiveProps) {
  const t = ui[lang];
  const { date } = await liveStatus(branch);
  const upcoming = branch.specialHours.filter((s) => s.date >= date).slice(0, 3);
  if (upcoming.length === 0) return null;
  return (
    <div className="mt-6 px-3">
      <p className="mb-2 text-sm font-semibold text-brass-light">{t.upcomingChanges}</p>
      <ul className="space-y-1 text-sm text-paper/80">
        {upcoming.map((s) => (
          <li key={s.date}>
            {formatShopDate(s.date, lang)}:{" "}
            {s.isClosed || s.opensMinute === null || s.closesMinute === null
              ? t.closedAllDay
              : describeInterval({ opens: s.opensMinute, closes: s.closesMinute }, lang)}
            {s.noteVi ? ` · ${pick(s.noteVi, s.noteEn, lang)}` : ""}
          </li>
        ))}
      </ul>
    </div>
  );
}
