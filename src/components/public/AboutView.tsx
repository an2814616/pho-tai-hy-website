import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { aboutPath, contactPath, menuPath, langAlternates, pick, ui, type Lang } from "@/lib/i18n";
import { PHONE_FULL_WIDTH } from "@/lib/media";
import { describeInterval, todayStatus } from "@/lib/hours";
import { getMainBranch, type PublicBranch } from "@/server/dal/branch";
import { getSiteSetting, paragraphs } from "@/server/dal/site";
import { ArrowRightIcon, ClockIcon, Ornament, PinIcon } from "./icons";
import { MenuImage } from "./MenuImage";
import { PhotoPageHeader } from "./PhotoPageHeader";

/**
 * Đầu trang Giới thiệu có ảnh: tiêu đề câu chuyện + năm thành lập từ CMS. Chỉ dùng dữ liệu có cache (không đọc giờ thật)
 * nên render ngoài `<Suspense>` – ảnh hiện ngay, không chờ phần thân.
 */
export async function AboutHeader({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const site = await getSiteSetting();
  const title = site ? pick(site.storyTitleVi, site.storyTitleEn, lang) : t.about;
  const eyebrow = site?.establishedYear ? `${t.siteName} · ${t.since} ${site.establishedYear}` : t.siteName;
  return <PhotoPageHeader page="about" eyebrow={eyebrow} title={title} />;
}

/** Trang Giới thiệu: câu chuyện của quán từ CMS (Cấu hình → Nội dung website). Tiêu đề nằm ở `AboutHeader`. */
export async function AboutView({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const [site, branch] = await Promise.all([getSiteSetting(), getMainBranch()]);
  const title = site ? pick(site.storyTitleVi, site.storyTitleEn, lang) : t.about;
  const story = site ? paragraphs(pick(site.storyVi, site.storyEn, lang)) : [];
  const [lede, ...rest] = story;

  return (
    <article>
      <div className="grid gap-10 md:grid-cols-12 md:gap-16">
        {site?.storyImage && (
          <div className="md:col-span-5">
            {/* Tấm ảnh in như trang chủ: viền trắng dày + bóng ấm; từ md nghiêng nhẹ. */}
            <div className="rounded-sm bg-card p-2 shadow-lift ring-1 ring-paper/10 md:sticky md:top-24 md:-rotate-2 md:p-3">
              <MenuImage
                image={site.storyImage}
                fallbackAlt={title}
                lang={lang}
                sizes={`(min-width: 768px) 40vw, ${PHONE_FULL_WIDTH}`}
                priority
                className="aspect-[4/5]! rounded-[2px]"
              />
            </div>
          </div>
        )}
        <div className={site?.storyImage ? "md:col-span-7" : "md:col-span-8"}>
          {lede && (
            // Câu mở đầu = trích dẫn: dấu ngoặc kép lớn màu đồng thau (như trang chủ).
            <blockquote>
              <span aria-hidden="true" className="-mb-7 block font-display text-7xl leading-none text-brass/55 md:-mb-9 md:text-8xl">
                &ldquo;
              </span>
              <p className="font-display text-2xl leading-snug text-paper md:text-3xl">{lede}</p>
            </blockquote>
          )}
          {rest.map((paragraph, index) => (
            <p key={index} className="mt-6 text-lg leading-8 text-paper/75">
              {paragraph}
            </p>
          ))}

          <Ornament className="mx-auto mt-12 text-brass md:mx-0" />

          {/* Ghé quán: địa chỉ + giờ hôm nay lấy từ CMS (Chi nhánh), không viết thêm nội dung. */}
          {branch && (
            <section aria-labelledby="about-visit" className="relative mt-10 overflow-hidden rounded-lg bg-card p-5 shadow-card ring-1 ring-paper/10 sm:p-6">
              <h2 id="about-visit" className="font-display text-2xl font-medium text-paper">
                {t.visitUs}
              </h2>
              <p className="mt-3 flex gap-3 text-paper/75">
                <PinIcon aria-hidden="true" className="mt-0.5 shrink-0 text-brass-light" />
                {branch.address}
              </p>
              <Suspense fallback={<div aria-hidden="true" className="mt-2 h-7" />}>
                <TodayLine branch={branch} lang={lang} />
              </Suspense>
              <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
                <Link
                  href={menuPath(lang)}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-brand px-6 font-medium text-paper shadow-card transition-[background-color,scale] duration-150 hover:bg-brand-dark active:scale-[0.97]"
                >
                  {t.viewMenu}
                  <ArrowRightIcon width={18} height={18} />
                </Link>
                <Link
                  href={contactPath(lang)}
                  className="inline-flex min-h-12 items-center justify-center rounded-sm bg-card px-6 font-medium text-brass-light shadow-card ring-1 ring-brass-light transition-[color,background-color,scale] duration-150 hover:bg-brand hover:text-paper active:scale-[0.97]"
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

/** Giờ hôm nay + đang mở / đã đóng. */
async function TodayLine({ branch, lang }: { branch: PublicBranch; lang: Lang }) {
  await connection(); // giờ mở cửa / ngày hôm nay tính theo lúc khách xem, không theo lúc build
  const t = ui[lang];
  const status = todayStatus(branch.openingHours, branch.specialHours);
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-paper/75">
      <ClockIcon aria-hidden="true" className="shrink-0 text-brass-light" />
      <span>
        {t.today}: <span className="tabular-nums text-paper">{describeInterval(status.today, lang)}</span>
      </span>
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider ${
          status.isOpen ? "bg-[#b9d8b0]/15 text-[#b9d8b0]" : "bg-paper/10 text-paper/75"
        }`}
      >
        <span aria-hidden="true" className={`size-1.5 rounded-full ${status.isOpen ? "bg-[#9fd49a]" : "bg-paper/60"}`} />
        {status.isOpen ? t.openNow : t.closedNow}
      </span>
    </p>
  );
}

export function aboutAlternates(lang: Lang) {
  return langAlternates(lang, aboutPath("vi"), aboutPath("en"));
}
