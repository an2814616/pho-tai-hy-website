import { ui, type Lang } from "@/lib/i18n";
import { getNewsPage } from "@/server/dal/posts";
import { PostCard } from "./PostCard";

/** Trang Tin tức: khuyến mãi còn hạn ở trên, tin tức mới nhất bên dưới. Gọi trong `<Suspense>`. */
export async function NewsView({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const { today, offers, news } = await getNewsPage();

  if (offers.length === 0 && news.length === 0) {
    return <p className="py-12 text-center text-ink-soft">{t.noPosts}</p>;
  }

  return (
    <div className="space-y-16">
      {offers.length > 0 && (
        <section aria-labelledby="offers" data-section="offers">
          <h2 id="offers" className="mb-6 border-b border-line pb-3 font-display text-3xl font-medium text-ink">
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
          <h2 id="news" className="mb-6 border-b border-line pb-3 font-display text-3xl font-medium text-ink">
            {t.latestNews}
          </h2>
          <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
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
        <div key={i} className="h-72 bg-paper-deep/70" />
      ))}
    </div>
  );
}
