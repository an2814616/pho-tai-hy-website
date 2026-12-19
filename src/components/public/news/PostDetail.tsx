import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { titleMentionsDish } from "@/lib/dish-seo";
import { formatShopDay } from "@/lib/hours";
import { formatPrice, menuItemPath, menuPath, newsPath, postPath, langAlternates, pick, ui, type Lang } from "@/lib/i18n";
import { PHONE_FULL_WIDTH } from "@/lib/media";
import { boldParts, parsePostBody } from "@/lib/post-body";
import { postDescription, postHasLang, postTitle } from "@/lib/post-seo";
import { getPublicMenu } from "@/server/dal/menu";
import { getPublicPost } from "@/server/dal/posts";
import { breadcrumbJsonLd, newsArticleJsonLd } from "@/server/seo/jsonld";
import { JsonLd } from "../StructuredData";
import { ArrowRightIcon } from "../icons";
import { MenuImage } from "../MenuImage";
import { offerDates } from "./PostCard";

/** Chi tiết bài: nhãn · tiêu đề · ngày · ảnh bìa · nội dung (văn bản thuần → đoạn). Không bọc `<Suspense>` (nội dung phải nằm trong HTML). */
export async function PostDetail({ lang, params }: { lang: Lang; params: Promise<{ slug: string }> }) {
  const t = ui[lang];
  const { slug } = await params;
  const post = await getPublicPost(slug);
  if (!post) notFound();

  const { today } = post;
  const title = pick(post.titleVi, post.titleEn, lang);
  const excerpt = pick(post.excerptVi, post.excerptEn, lang);
  const body = parsePostBody(pick(post.bodyVi, post.bodyEn, lang), title);
  const isOffer = post.type === "PROMOTION";
  // Món được nhắc trong tiêu đề bài (Phở Lõi Rùa, Phở Bắp Hoa…) → link sang trang món.
  const dishes = isOffer
    ? []
    : (await getPublicMenu())
        .filter((category) => category.layout !== "PRICE_TAGS")
        .flatMap((category) => category.items)
        .filter((item) => titleMentionsDish(post.titleVi, item.nameVi))
        .slice(0, 4);
  const ended = isOffer && post.promoEndsOn !== null && post.promoEndsOn < today;

  return (
    <article className="mx-auto max-w-3xl">
      <JsonLd data={newsArticleJsonLd(post, lang, t.siteName)} />
      <JsonLd
        data={breadcrumbJsonLd(
          [
            { name: t.newsAndOffers, path: newsPath(lang) },
            { name: title, path: postPath(lang, post.slug) },
          ],
          lang,
        )}
      />
      <Link href={newsPath(lang)} className="mb-6 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-paper/15 bg-card/80 px-4 text-sm font-medium text-paper/75 shadow-card transition-colors hover:border-paper/40 hover:text-paper">
        ← {t.allNews}
      </Link>
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.1em] text-brass-light md:tracking-[0.18em]">
        {isOffer ? t.promotion : t.news}
        {post.publishedAt ? ` · ${formatShopDay(post.publishedAt, lang)}` : ""}
      </p>
      <h1 className="font-display text-3xl font-medium leading-[1.15] tracking-tight text-paper sm:text-4xl md:text-5xl">{title}</h1>
      <p className="mt-4 text-lg leading-relaxed text-paper/75 sm:mt-5 sm:text-xl">{excerpt}</p>

      {isOffer && (
        <p
          role={ended ? "status" : undefined}
          data-offer-state={ended ? "ended" : "active"}
          className={`mt-6 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold ${ended ? "bg-paper/10 text-paper/75" : "bg-brand text-paper shadow-card"}`}
        >
          {ended ? t.offerEnded : offerDates(post, lang, today)}
        </p>
      )}

      {post.coverImage && (
        <div className="mt-8 overflow-hidden rounded-lg shadow-lift ring-1 ring-paper/10 sm:mt-10">
          <MenuImage
            image={post.coverImage}
            fallbackAlt={title}
            lang={lang}
            sizes={`(min-width: 768px) 768px, ${PHONE_FULL_WIDTH}`}
            priority
          />
        </div>
      )}

      <div className="mt-8 space-y-6 text-[1.0625rem] leading-8 text-paper sm:mt-10 sm:text-lg">
        {body.map((block, index) => {
          if (block.kind === "heading") {
            const Heading = block.level === 2 ? "h2" : "h3";
            return (
              <Heading
                key={index}
                className={`pt-4 font-display font-medium leading-snug text-paper ${block.level === 2 ? "text-2xl sm:text-3xl" : "text-xl sm:text-2xl"}`}
              >
                {block.text}
              </Heading>
            );
          }
          if (block.kind === "list") {
            return (
              <ul key={index} className="list-disc space-y-2 pl-6 marker:text-brass">
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>
                    <RichText text={item} />
                  </li>
                ))}
              </ul>
            );
          }
          return (
            <p key={index} className="whitespace-pre-line">
              <RichText text={block.text} />
            </p>
          );
        })}
      </div>

      {dishes.length > 0 && (
        <section aria-labelledby="post-dishes" className="mt-12">
          <h2 id="post-dishes" className="font-display text-2xl font-medium text-paper sm:text-3xl">
            {t.postDishes}
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {dishes.map((item) => (
              <li key={item.id} className="relative flex items-center gap-4 rounded-lg bg-card p-3 shadow-card ring-1 ring-paper/10">
                {item.image && (
                  <div className="w-20 shrink-0 overflow-hidden rounded-md">
                    <MenuImage image={item.image} fallbackAlt="" lang={lang} sizes="80px" aspectClass="aspect-square" />
                  </div>
                )}
                <div>
                  <Link
                    href={menuItemPath(lang, item.slug)}
                    className="font-display text-xl font-medium leading-snug text-paper after:absolute after:inset-0 hover:text-brass-light"
                  >
                    {pick(item.nameVi, item.nameEn, lang)}
                  </Link>
                  <p className="mt-0.5 font-semibold tabular-nums text-brass-light">{formatPrice(item.price, lang, item.priceMax)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-12 grid gap-3 border-t border-paper/15 pt-8 sm:flex sm:flex-wrap sm:gap-x-8">
        <Link
          href={menuPath(lang)}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-brand px-6 font-medium text-paper shadow-card transition-[background-color,scale] duration-150 hover:bg-brand-dark active:scale-[0.97]"
        >
          {t.viewMenu}
          <ArrowRightIcon width={18} height={18} />
        </Link>
        <Link href={newsPath(lang)} className="inline-flex min-h-12 items-center justify-center rounded-sm border border-paper/25 px-6 font-medium text-paper hover:border-paper sm:border-0 sm:px-0 sm:underline sm:decoration-paper/30 sm:underline-offset-[6px] sm:hover:decoration-paper">
          {t.allNews}
        </Link>
      </div>
    </article>
  );
}

function RichText({ text }: { text: string }) {
  return boldParts(text).map((part, index) => (part.bold ? <strong key={index}>{part.text}</strong> : part.text));
}

/**
 * Metadata trang chi tiết bài (dùng chung vi/en). Không có bài → noindex; nội dung trang tự hiện "Không tìm thấy".
 */
export async function postMetadata(slug: string, lang: Lang): Promise<Metadata> {
  const post = await getPublicPost(slug);
  if (!post) return { robots: { index: false } };
  const title = pick(post.titleVi, post.titleEn, lang);
  const paths = langAlternates(lang, postPath("vi", post.slug), postPath("en", post.slug));
  return {
    title: postTitle(title),
    description: postDescription(pick(post.excerptVi, post.excerptEn, lang), pick(post.bodyVi, post.bodyEn, lang), title),
    // Chưa dịch đủ → không khai báo cặp hreflang; trang /en (đang hiện tiếng Việt) không lập chỉ mục.
    alternates: postHasLang(post, "en") ? paths : { canonical: paths.canonical },
    ...(!postHasLang(post, lang) && { robots: { index: false, follow: true } }),
  };
}
