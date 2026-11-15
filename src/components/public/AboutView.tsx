import Link from "next/link";
import { connection } from "next/server";
import { aboutPath, contactPath, menuPath, pick, ui, type Lang } from "@/lib/i18n";
import { PHONE_FULL_WIDTH } from "@/lib/media";
import { describeInterval, todayStatus } from "@/lib/hours";
import { getMainBranch } from "@/server/dal/branch";
import { getSiteSetting, paragraphs } from "@/server/dal/site";
import { ArrowRightIcon, ClockIcon, Ornament, PinIcon } from "./icons";
import { MenuImage } from "./MenuImage";
import { PageHeader } from "./PageHeader";

/** Trang Giới thiệu: câu chuyện của quán từ CMS (Cấu hình → Nội dung website). */
export async function AboutView({ lang }: { lang: Lang }) {
  await connection(); // giờ mở cửa / ngày hôm nay tính theo lúc khách xem, không theo lúc build
  const t = ui[lang];
  const [site, branch] = await Promise.all([getSiteSetting(), getMainBranch()]);
  const status = branch ? todayStatus(branch.openingHours, branch.specialHours) : null;
  const title = site ? pick(site.storyTitleVi, site.storyTitleEn, lang) : t.about;
  const story = site ? paragraphs(pick(site.storyVi, site.storyEn, lang)) : [];
  const [lede, ...rest] = story;
  const eyebrow = site?.establishedYear ? `${t.siteName} · ${t.since} ${site.establishedYear}` : t.siteName;

  return (
    <article>
      <PageHeader eyebrow={eyebrow} title={title} />
      <div className="grid gap-10 md:grid-cols-12 md:gap-16">
        {site?.storyImage && (
          <div className="md:col-span-5">
            <div className="md:sticky md:top-24">
              <MenuImage
                image={site.storyImage}
                fallbackAlt={title}
                lang={lang}
                sizes={`(min-width: 768px) 40vw, ${PHONE_FULL_WIDTH}`}
                priority
                className="aspect-[4/5]! rounded-sm"
              />
            </div>
          </div>
        )}
        <div className={site?.storyImage ? "md:col-span-7" : "md:col-span-8"}>
          {lede && (
            <p className="border-l-2 border-brass pl-4 font-display text-2xl leading-snug text-ink sm:pl-6 md:text-3xl">
              {lede}
            </p>
          )}
          {rest.map((paragraph, index) => (
            <p key={index} className="mt-6 text-lg leading-8 text-ink-soft">
              {paragraph}
            </p>
          ))}

          <Ornament className="mx-auto mt-12 text-brass md:mx-0" />

          {/* Ghé quán: địa chỉ + giờ hôm nay lấy từ CMS (Chi nhánh), không viết thêm nội dung. */}
          {branch && (
            <section aria-labelledby="about-visit" className="mt-10 rounded-sm border border-line bg-paper-deep/40 p-5 sm:p-6">
              <h2 id="about-visit" className="font-display text-2xl font-medium text-ink">
                {t.visitUs}
              </h2>
              <p className="mt-3 flex gap-3 text-ink-soft">
                <PinIcon aria-hidden="true" className="mt-0.5 shrink-0 text-brass-ink" />
                {branch.address}
              </p>
              {status && (
                <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-soft">
                  <ClockIcon aria-hidden="true" className="shrink-0 text-brass-ink" />
                  <span>
                    {t.today}: <span className="tabular-nums text-ink">{describeInterval(status.today, lang)}</span>
                  </span>
                  <span
                    className={`rounded-sm px-2 py-0.5 text-xs font-semibold uppercase tracking-wider ${
                      status.isOpen ? "bg-[#e3ecdf] text-[#2f5a2a]" : "bg-ink/10 text-ink-soft"
                    }`}
                  >
                    {status.isOpen ? t.openNow : t.closedNow}
                  </span>
                </p>
              )}
              <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
                <Link
                  href={menuPath(lang)}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-brand px-6 font-medium text-paper hover:bg-brand-dark"
                >
                  {t.viewMenu}
                  <ArrowRightIcon width={18} height={18} />
                </Link>
                <Link
                  href={contactPath(lang)}
                  className="inline-flex min-h-12 items-center justify-center rounded-sm border border-brand px-6 font-medium text-brand hover:bg-brand hover:text-paper"
                >
                  {t.contact}
                </Link>
              </div>
            </section>
          )}
        </div>
      </div>
    </article>
  );
}

export function AboutViewFallback() {
  return <div aria-hidden="true" className="h-[32rem] bg-paper-deep/60" />;
}

export function aboutAlternates() {
  return { languages: { vi: aboutPath("vi"), en: aboutPath("en") } };
}
