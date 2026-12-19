import Link from "next/link";
import { menuPath, ui, type Lang } from "@/lib/i18n";
import { getNewsPage } from "@/server/dal/posts";
import { getSiteSetting } from "@/server/dal/site";
import { BowlMotif } from "../icons";
import { PostCard } from "./PostCard";

/** Trang Tin tức: khuyến mãi còn hạn ở trên, tin tức mới nhất bên dưới. Gọi trong `<Suspense>`. */
export async function NewsView({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const { today, offers, news } = await getNewsPage();

  if (offers.length === 0 && news.length === 0) {
    const site = await getSiteSetting();
    const socials = [
      { label: "Facebook", href: site?.facebookUrl },
      { label: "Instagram", href: site?.instagramUrl },
      { label: "TikTok", href: site?.tiktokUrl },
    ].filter((s): s is { label: string; href: string } => Boolean(s.href));
    return (
      <div data-empty="news" className="mx-auto flex max-w-sm flex-col items-center py-10 text-center sm:py-14">
        <BowlMotif className="w-24 text-brass" />
        <p className="mt-4 font-display text-2xl font-medium text-paper">{t.noPosts}</p>
        {socials.length > 0 && <p className="mt-2 text-paper/75">{t.noPostsHint}</p>}
        <div className="mt-8 grid w-full gap-3">
          {socials.length > 0 && (
            <div className={`grid gap-3 ${socials.length > 1 ? "grid-cols-2" : ""}`}>
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-12 items-center justify-center rounded-sm border border-paper/25 px-4 font-medium text-paper hover:border-paper"
                >
                  {s.label}
                </a>
              ))}
            </div>
          )}
          <Link
            href={menuPath(lang)}
            className="inline-flex min-h-12 items-center justify-center rounded-sm bg-brand px-5 font-medium text-paper hover:bg-brand-dark"
          >
            {t.viewMenu}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-16">
      {offers.length > 0 && (
        <section aria-labelledby="offers" data-section="offers">
          <h2 id="offers" className="mb-6 border-b border-paper/15 pb-3 font-display text-3xl font-medium text-paper">
            {t.currentOffers}
          </h2>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {offers.map((post) => (
              <li key={post.id}>
                <PostCard post={post} lang={lang} today={today} tone="offer" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {news.length > 0 && (
        <section aria-labelledby="news" data-section="news">
          <h2 id="news" className="mb-6 border-b border-paper/15 pb-3 font-display text-3xl font-medium text-paper">
            {t.latestNews}
          </h2>
          <ul className="grid gap-5 sm:grid-cols-2 md:gap-8 lg:grid-cols-3">
            {news.map((post) => (
              <li key={post.id}>
                <PostCard post={post} lang={lang} today={today} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function NewsViewFallback() {
  return (
    <div aria-hidden="true" className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-72 bg-paper/[0.06]" />
      ))}
    </div>
  );
}
