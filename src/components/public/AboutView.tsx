import Link from "next/link";
import { aboutPath, contactPath, menuPath, pick, ui, type Lang } from "@/lib/i18n";
import { getSiteSetting, paragraphs } from "@/server/dal/site";
import { ArrowRightIcon } from "./icons";
import { MenuImage } from "./MenuImage";
import { PageHeader } from "./PageHeader";

/** Trang Giới thiệu: câu chuyện của quán từ CMS (Cấu hình → Nội dung website). */
export async function AboutView({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const site = await getSiteSetting();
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
                sizes="(min-width: 768px) 40vw, 100vw"
                priority
                className="aspect-[4/5]! rounded-sm"
              />
            </div>
          </div>
        )}
        <div className={site?.storyImage ? "md:col-span-7" : "md:col-span-8"}>
          {lede && <p className="font-display text-2xl leading-snug text-ink md:text-3xl">{lede}</p>}
          {rest.map((paragraph, index) => (
            <p key={index} className="mt-6 text-lg leading-8 text-ink-soft">
              {paragraph}
            </p>
          ))}

          <div className="mt-12 flex flex-wrap gap-x-8 gap-y-4 border-t border-line pt-8">
            <Link
              href={menuPath(lang)}
              className="inline-flex items-center gap-2 rounded-sm bg-brand px-6 py-3.5 font-medium text-paper hover:bg-brand-dark"
            >
              {t.viewMenu}
              <ArrowRightIcon width={18} height={18} />
            </Link>
            <Link
              href={contactPath(lang)}
              className="inline-flex items-center gap-2 py-3.5 font-medium text-ink underline decoration-line underline-offset-[6px] hover:decoration-ink"
            >
              {t.visitUs}
            </Link>
          </div>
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
