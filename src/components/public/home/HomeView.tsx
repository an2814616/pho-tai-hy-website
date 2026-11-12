import Link from "next/link";
import type { ReactNode } from "react";
import { directionsUrl, phoneDigits, zaloUrl } from "@/lib/branch-links";
import { DAY_NAMES, describeInterval, formatShopDate, shopNow, todayStatus, WEEK_ORDER } from "@/lib/hours";
import { aboutPath, formatPrice, menuItemPath, menuPath, newsPath, pick, ui, type Lang } from "@/lib/i18n";
import { mediaDefaultSrc, mediaSrcSet, type MediaImage } from "@/lib/media";
import { getMainBranch, type PublicBranch } from "@/server/dal/branch";
import { getSignatureItems, type PublicMenuItem } from "@/server/dal/menu";
import { getHomePosts, type PublicPost } from "@/server/dal/posts";
import { getSiteSetting, paragraphs, type PublicSiteSetting } from "@/server/dal/site";
import { ArrowRightIcon, ChatIcon, ClockIcon, PhoneIcon, PinIcon } from "../icons";
import { MenuImage } from "../MenuImage";
import { PostCard } from "../news/PostCard";

const container = "mx-auto max-w-6xl px-4 md:px-6";
const eyebrow = "text-xs font-semibold uppercase tracking-[0.18em] text-brass";
const primaryButton =
  "inline-flex items-center gap-2 rounded-sm bg-brand px-6 py-3.5 font-medium text-paper transition-colors hover:bg-brand-dark";

/** Nội dung mặc định khi chưa có SiteSetting (chưa seed). */
const FALLBACK: Record<Lang, { title: string; text: string; storyTitle: string }> = {
  vi: { title: "Phở Tài Hy", text: ui.vi.tagline, storyTitle: "Câu chuyện của quán" },
  en: { title: "Phở Tài Hy", text: ui.en.tagline, storyTitle: "Our story" },
};

/**
 * Landing page (trang chủ vi/en): mở đầu · món nên thử · câu chuyện · ghé quán.
 * Mọi nội dung lấy từ DB (CMS) – không có số liệu "tiếp thị" viết cứng.
 * Đọc lúc request → trang bọc trong `<Suspense fallback={<HomeViewFallback />}>`.
 */
export async function HomeView({ lang }: { lang: Lang }) {
  const [site, branch, items, posts] = await Promise.all([
    getSiteSetting(),
    getMainBranch(),
    getSignatureItems(6),
    getHomePosts(),
  ]);
  // Khuyến mãi đang chạy ưu tiên trước, rồi tin mới – tối đa 3 thẻ.
  const highlights = [...posts.offers, ...posts.news].slice(0, 3);
  return (
    <>
      <Hero lang={lang} site={site} branch={branch} />
      {items.length > 0 && <SignatureDishes lang={lang} items={items} />}
      {highlights.length > 0 && <NewsHighlights lang={lang} posts={highlights} />}
      {site && <Story lang={lang} site={site} />}
      {branch && <Visit lang={lang} branch={branch} />}
    </>
  );
}

function Hero({ lang, site, branch }: { lang: Lang; site: PublicSiteSetting | null; branch: PublicBranch | null }) {
  const t = ui[lang];
  const title = site ? pick(site.heroTitleVi, site.heroTitleEn, lang) : FALLBACK[lang].title;
  const text = site ? pick(site.heroTextVi, site.heroTextEn, lang) : FALLBACK[lang].text;
  const status = branch && todayStatus(branch.openingHours, branch.specialHours);

  return (
    <section className="border-b border-line">
      <div className={`${container} grid items-center gap-10 py-12 md:grid-cols-12 md:gap-12 md:py-20`}>
        <div className="md:col-span-6">
          <p className={`${eyebrow} mb-5`}>
            {t.siteName}
            {site?.establishedYear ? ` · ${t.since} ${site.establishedYear}` : ` · ${t.tagline}`}
          </p>
          <h1 className="font-display text-[2.6rem] font-medium leading-[1.05] tracking-tight text-ink md:text-6xl">
            {title}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">{text}</p>
          <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link href={menuPath(lang)} className={primaryButton}>
              {t.viewMenu}
              <ArrowRightIcon width={18} height={18} />
            </Link>
            {branch && (
              <a
                href={directionsUrl(branch)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-medium text-ink underline decoration-line decoration-1 underline-offset-[6px] hover:decoration-ink"
              >
                <PinIcon width={18} height={18} />
                {t.directions}
              </a>
            )}
          </div>

          {branch && status && (
            <dl className="mt-12 grid gap-6 border-t border-line pt-6 text-sm sm:grid-cols-2">
              <div className="flex gap-3">
                <ClockIcon className="mt-0.5 shrink-0 text-brand" />
                <div>
                  <dt className="text-ink-soft">{t.today}</dt>
                  <dd className="font-medium text-ink">
                    {describeInterval(status.today, lang)}{" "}
                    <span className={status.isOpen ? "text-[#2f5a2a]" : "text-ink-soft"}>
                      · {status.isOpen ? t.openNow : t.closedNow}
                    </span>
                  </dd>
                </div>
              </div>
              <div className="flex gap-3">
                <PinIcon className="mt-0.5 shrink-0 text-brand" />
                <div>
                  <dt className="text-ink-soft">{t.address}</dt>
                  <dd className="font-medium text-ink">{branch.address}</dd>
                </div>
              </div>
            </dl>
          )}
        </div>

        <div className="md:col-span-6">
          {site?.heroImage ? (
            <HeroImage image={site.heroImage} alt={title} lang={lang} />
          ) : (
            <TodayCard lang={lang} branch={branch} />
          )}
        </div>
      </div>
    </section>
  );
}

function HeroImage({ image, alt, lang }: { image: MediaImage; alt: string; lang: Lang }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- ảnh đã nén sẵn nhiều cỡ bằng sharp, phục vụ qua /media
    <img
      src={mediaDefaultSrc(image)}
      srcSet={mediaSrcSet(image)}
      sizes="(min-width: 768px) 50vw, 100vw"
      alt={pick(image.altVi, image.altEn, lang) || alt}
      width={image.width}
      height={image.height}
      fetchPriority="high"
      className="aspect-[4/5] w-full rounded-sm bg-paper-deep object-cover md:aspect-[5/6]"
    />
  );
}

/** Khi chưa có ảnh trang chủ: tấm thẻ kiểu bảng hiệu in – giờ mở cửa hôm nay (dữ liệu thật). */
function TodayCard({ lang, branch }: { lang: Lang; branch: PublicBranch | null }) {
  const t = ui[lang];
  const status = branch && todayStatus(branch.openingHours, branch.specialHours);
  return (
    <div className="relative bg-brand p-3 text-paper">
      <div className="flex min-h-80 flex-col justify-between gap-8 border border-paper/30 p-7 md:aspect-[5/6] md:p-10">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e9c99b]">{t.openingHours}</p>
          <p className="mt-3 font-display text-4xl italic md:text-5xl">{t.siteName}</p>
        </div>
        {status && (
          <div>
            <p className="text-sm uppercase tracking-[0.18em] text-paper/70">{t.today}</p>
            <p className="mt-2 font-display text-5xl font-medium tabular-nums md:text-6xl">
              {describeInterval(status.today, lang)}
            </p>
            <p className="mt-3 text-paper/80">{status.isOpen ? t.openNow : t.closedNow}</p>
          </div>
        )}
        {branch && (
          <a
            href={`tel:${phoneDigits(branch.phone)}`}
            className="inline-flex items-center gap-2 self-start border-b border-paper/40 pb-1 text-paper hover:border-paper"
          >
            <PhoneIcon width={18} height={18} />
            {branch.phone}
          </a>
        )}
      </div>
    </div>
  );
}

function SectionHeading({ id, kicker, title, action }: { id: string; kicker: string; title: string; action?: ReactNode }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4 md:mb-12">
      <div>
        <p className={`${eyebrow} mb-3`}>{kicker}</p>
        <h2 id={id} className="font-display text-4xl font-medium tracking-tight text-ink md:text-5xl">
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

function SignatureDishes({ lang, items }: { lang: Lang; items: PublicMenuItem[] }) {
  const t = ui[lang];
  const withPhotos = items.length >= 3 && items.every((item) => item.image);
  const action = (
    <Link
      href={menuPath(lang)}
      className="inline-flex items-center gap-2 font-medium text-brand underline-offset-[6px] hover:underline"
    >
      {t.viewFullMenu}
      <ArrowRightIcon width={18} height={18} />
    </Link>
  );

  return (
    <section className={`${container} py-16 md:py-24`} aria-labelledby="signature">
      <SectionHeading id="signature" kicker={t.printedMenu} title={t.signatureDishes} action={action} />
      {withPhotos ? (
        <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const name = pick(item.nameVi, item.nameEn, lang);
            const description = pick(item.descriptionVi, item.descriptionEn, lang);
            return (
              <li key={item.id} className="group relative">
                <MenuImage image={item.image} fallbackAlt={name} lang={lang} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="rounded-sm" />
                <div className="mt-5 flex items-baseline justify-between gap-4">
                  <h3 className="font-display text-2xl font-medium text-ink">
                    <Link href={menuItemPath(lang, item.slug)} className="after:absolute after:inset-0 group-hover:underline group-hover:underline-offset-4">
                      {name}
                    </Link>
                  </h3>
                  <p className="shrink-0 tabular-nums text-brand">{formatPrice(item.price, lang)}</p>
                </div>
                {description && <p className="mt-2 line-clamp-2 text-ink-soft">{description}</p>}
              </li>
            );
          })}
        </ul>
      ) : (
        <ul className="grid gap-x-16 gap-y-8 md:grid-cols-2">
          {items.map((item) => {
            const name = pick(item.nameVi, item.nameEn, lang);
            const description = pick(item.descriptionVi, item.descriptionEn, lang);
            return (
              <li key={item.id} className="relative">
                <div className="flex items-baseline gap-3">
                  <h3 className="font-display text-2xl font-medium text-ink">
                    <Link href={menuItemPath(lang, item.slug)} className="after:absolute after:inset-0 hover:underline hover:underline-offset-4">
                      {name}
                    </Link>
                  </h3>
                  <span aria-hidden="true" className="mb-1.5 flex-1 border-b border-dotted border-ink/30" />
                  <p className="shrink-0 tabular-nums text-brand">{formatPrice(item.price, lang)}</p>
                </div>
                {description && <p className="mt-1.5 text-ink-soft">{description}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function NewsHighlights({ lang, posts }: { lang: Lang; posts: PublicPost[] }) {
  const t = ui[lang];
  const today = shopNow().date;
  const action = (
    <Link
      href={newsPath(lang)}
      className="inline-flex items-center gap-2 font-medium text-brand underline-offset-[6px] hover:underline"
    >
      {t.allNews}
      <ArrowRightIcon width={18} height={18} />
    </Link>
  );
  return (
    <section className={`${container} border-t border-line py-16 md:py-24`} aria-labelledby="home-news">
      <SectionHeading id="home-news" kicker={t.news} title={t.newsAndOffers} action={action} />
      <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <li key={post.id}>
            <PostCard post={post} lang={lang} today={today} tone={post.type === "PROMOTION" ? "offer" : "light"} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Story({ lang, site }: { lang: Lang; site: PublicSiteSetting }) {
  const t = ui[lang];
  const title = pick(site.storyTitleVi, site.storyTitleEn, lang);
  const story = paragraphs(pick(site.storyVi, site.storyEn, lang));
  const [lede, ...rest] = story;

  return (
    <section className="bg-paper-deep" aria-labelledby="story-title">
      <div className={`${container} grid items-center gap-10 py-16 md:grid-cols-12 md:gap-16 md:py-24`}>
        {site.storyImage && (
          <div className="md:col-span-5">
            <MenuImage image={site.storyImage} fallbackAlt={title} lang={lang} sizes="(min-width: 768px) 40vw, 100vw" className="aspect-[4/5]! rounded-sm" />
          </div>
        )}
        <div className={site.storyImage ? "md:col-span-7" : "md:col-span-8 md:col-start-3"}>
          <p className={`${eyebrow} mb-3`}>
            {t.about}
            {site.establishedYear ? ` · ${t.since} ${site.establishedYear}` : ""}
          </p>
          <h2 id="story-title" className="font-display text-4xl font-medium tracking-tight text-ink md:text-5xl">
            {title}
          </h2>
          {lede && <p className="mt-6 font-display text-2xl leading-snug text-ink md:text-[1.75rem]">{lede}</p>}
          {rest[0] && <p className="mt-5 text-lg leading-relaxed text-ink-soft">{rest[0]}</p>}
          <Link
            href={aboutPath(lang)}
            className="mt-8 inline-flex items-center gap-2 font-medium text-brand underline-offset-[6px] hover:underline"
          >
            {t.readOurStory}
            <ArrowRightIcon width={18} height={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}

function Visit({ lang, branch }: { lang: Lang; branch: PublicBranch }) {
  const t = ui[lang];
  const status = todayStatus(branch.openingHours, branch.specialHours);
  const upcoming = branch.specialHours.filter((s) => s.date >= status.date).slice(0, 3);
  const note = branch.hoursNoteVi ? pick(branch.hoursNoteVi, branch.hoursNoteEn, lang) : null;
  const outline =
    "inline-flex items-center gap-2 rounded-sm border border-paper/30 px-5 py-3 font-medium text-paper transition-colors hover:border-paper";

  return (
    <section id="ghe-quan" className="bg-ink text-paper" aria-labelledby="visit-title">
      <div className={`${container} grid gap-12 py-16 md:grid-cols-12 md:py-24`}>
        <div className="md:col-span-5">
          <p className={`${eyebrow} mb-3`}>{t.visitUs}</p>
          <h2 id="visit-title" className="font-display text-4xl font-medium leading-tight tracking-tight md:text-5xl">
            {branch.address}
          </h2>
          <p className="mt-4">
            <a href={`tel:${phoneDigits(branch.phone)}`} className="text-lg text-paper/80 hover:text-paper">
              {branch.phone}
            </a>
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={directionsUrl(branch)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-sm bg-paper px-5 py-3 font-medium text-ink transition-colors hover:bg-paper-deep"
            >
              <PinIcon width={18} height={18} />
              {t.directions}
            </a>
            <a href={`tel:${phoneDigits(branch.phone)}`} className={outline}>
              <PhoneIcon width={18} height={18} />
              {t.callNow}
            </a>
            <a href={zaloUrl(branch.zaloPhone ?? branch.phone)} target="_blank" rel="noopener noreferrer" className={outline}>
              <ChatIcon width={18} height={18} />
              Zalo
            </a>
          </div>
        </div>

        <div className="md:col-span-6 md:col-start-7">
          <div className="flex items-baseline justify-between border-b border-paper/15 pb-3">
            <h3 className="font-display text-2xl">{t.openingHours}</h3>
            <span className={`text-sm ${status.isOpen ? "text-[#b9d8b0]" : "text-paper/60"}`}>
              {status.isOpen ? t.openNow : t.closedNow}
            </span>
          </div>
          <table className="w-full text-left">
            <tbody>
              {WEEK_ORDER.map((d) => {
                const day = branch.openingHours.find((h) => h.dayOfWeek === d);
                const isToday = d === status.dayOfWeek;
                const interval = !day || day.isClosed ? null : { opens: day.opensMinute, closes: day.closesMinute };
                return (
                  <tr
                    key={d}
                    aria-current={isToday ? "date" : undefined}
                    className={`border-b border-paper/10 ${isToday ? "text-paper" : "text-paper/70"}`}
                  >
                    <th scope="row" className={`py-2.5 ${isToday ? "font-semibold" : "font-normal"}`}>
                      {DAY_NAMES[lang][d]}
                      {isToday && <span className="ml-2 text-xs uppercase tracking-wider text-[#e9c99b]">{t.today}</span>}
                    </th>
                    <td className={`py-2.5 text-right tabular-nums ${isToday ? "font-semibold" : ""}`}>
                      {describeInterval(interval, lang)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {note && <p className="mt-4 whitespace-pre-line text-sm text-paper/60">{note}</p>}
          {upcoming.length > 0 && (
            <div className="mt-6">
              <p className="mb-2 text-sm font-semibold text-[#e9c99b]">{t.upcomingChanges}</p>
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
          )}
        </div>
      </div>
    </section>
  );
}

/** Khung giữ chỗ: giữ bố cục phần mở đầu để trang không nhảy khi dữ liệu về. */
export function HomeViewFallback() {
  return (
    <div aria-hidden="true" className="border-b border-line">
      <div className={`${container} grid gap-12 py-12 md:grid-cols-12 md:py-20`}>
        <div className="space-y-5 md:col-span-6">
          <div className="h-3 w-40 bg-line" />
          <div className="h-14 w-full bg-paper-deep" />
          <div className="h-14 w-3/4 bg-paper-deep" />
          <div className="h-20 w-full bg-paper-deep/60" />
        </div>
        <div className="aspect-[4/5] bg-paper-deep md:col-span-6 md:aspect-[5/6]" />
      </div>
    </div>
  );
}
