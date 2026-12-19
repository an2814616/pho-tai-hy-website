import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { aboutPath, contactPath, menuPath, langAlternates, pick, ui, type Lang } from "@/lib/i18n";
import { PHONE_FULL_WIDTH } from "@/lib/media";
import { describeInterval, todayStatus, uniformHours } from "@/lib/hours";
import { getMainBranch, type PublicBranch } from "@/server/dal/branch";
import { getSiteSetting, getSpacePhotos, paragraphs } from "@/server/dal/site";
import { ArrowRightIcon, ClockIcon, Ornament, PinIcon } from "./icons";
import { GoogleReviews } from "./GoogleReviews";
import { SpaceGallery } from "./home/SpaceGallery";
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

/** Trang Giới thiệu: câu chuyện từ CMS → một ngày ở quán → ảnh không gian → đánh giá Google + ghé quán. Tiêu đề nằm ở `AboutHeader`. */
export async function AboutView({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const [site, branch, photos] = await Promise.all([getSiteSetting(), getMainBranch(), getSpacePhotos()]);
  const title = site ? pick(site.storyTitleVi, site.storyTitleEn, lang) : t.about;
  const story = site ? paragraphs(pick(site.storyVi, site.storyEn, lang)) : [];
  const [lede, ...rest] = story;

  return (
    <article className="space-y-14 md:space-y-24">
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

        </div>
      </div>

      <DayAtShop lang={lang} hours={branch && uniformHours(branch.openingHours)} />

      <SpaceGallery lang={lang} photos={photos} />

      {/* Ghé quán: địa chỉ + giờ hôm nay lấy từ CMS (Chi nhánh), cạnh đánh giá Google. */}
      {branch && (
        <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
          <GoogleReviews branch={branch} lang={lang} id="about-reviews" />
          <section aria-labelledby="about-visit" className="rounded-xl bg-card p-5 shadow-card ring-1 ring-paper/10 sm:p-6">
            <Ornament className="mb-5 text-brass" />
            <h2 id="about-visit" className="font-display text-3xl font-medium text-paper">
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
                className="inline-flex min-h-12 items-center justify-center rounded-sm px-6 font-medium text-paper ring-1 ring-paper/25 transition-[background-color,scale] duration-150 hover:bg-paper/10 active:scale-[0.97]"
              >
                {t.contact}
              </Link>
            </div>
          </section>
        </div>
      )}
    </article>
  );
}

const MOMENTS = {
  vi: [
    ["Từ sớm", "Ninh nước dùng", "Nồi nước dùng xương bò được ninh kỹ từ sớm, giữ lửa đều để nước trong và ngọt."],
    ["Chuẩn bị", "Thịt bò tươi", "Thịt bò được chọn kỹ, thái mỏng ngay tại quán."],
    ["Mở cửa", "Tô phở đầu tiên", "Trụng bánh, xếp thịt, chan nước dùng sôi. Tô phở ra bàn còn bốc khói."],
    ["Cả ngày", "Bên bàn ăn", "Rau thơm để cạnh tô, anh chị nêm theo khẩu vị của mình."],
  ],
  en: [
    ["Early", "Simmering the broth", "The beef-bone broth simmers from early on, over a steady flame so it stays clear and sweet."],
    ["Prep", "Fresh beef", "The beef is carefully chosen and sliced thin right here."],
    ["Opening", "The first bowl", "Noodles blanched, beef laid on, boiling broth poured. It reaches you still steaming."],
    ["All day", "At the table", "Fresh herbs by your bowl, seasoned the way you like."],
  ],
} as const;

/** Một ngày ở quán: 4 khoảnh khắc trên một đường kẻ đồng (điện thoại: dọc, máy tính: ngang). */
function DayAtShop({ lang, hours }: { lang: Lang; hours: ReturnType<typeof uniformHours> | null }) {
  const t = ui[lang];
  return (
    <section aria-labelledby="about-day">
      <header className="mb-8 text-center md:mb-12">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass-light">{t.behindKicker}</p>
        <h2 id="about-day" className="mt-2 font-display text-4xl font-medium leading-tight tracking-tight text-paper md:text-6xl">
          {t.behindTitle}
        </h2>
      </header>
      <ol className="relative ml-3 border-l border-brass/60 md:ml-0 md:grid md:grid-cols-4 md:gap-6 md:border-l-0 md:border-t">
        {MOMENTS[lang].map(([time, title, text], i) => (
          <li key={title} className="reveal relative pb-8 pl-7 last:pb-0 md:pb-0 md:pl-0 md:pt-8">
            <span aria-hidden="true" className="absolute -left-[0.4rem] top-1.5 size-3 rounded-full bg-brass-light ring-4 ring-table md:-top-[0.4rem] md:left-0" />
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass-light">
              {time}
              {i === 2 && hours && <span className="ml-2 normal-case tracking-normal">{describeInterval(hours, lang)}</span>}
            </p>
            <h3 className="mt-1.5 font-display text-2xl font-medium text-paper">{title}</h3>
            <p className="mt-2 leading-relaxed text-paper/75">{text}</p>
          </li>
        ))}
      </ol>
    </section>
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
