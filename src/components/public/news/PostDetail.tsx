import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatShopDay, shopNow } from "@/lib/hours";
import { menuPath, newsPath, pick, ui, type Lang } from "@/lib/i18n";
import { getPublicPost } from "@/server/dal/posts";
import { paragraphs } from "@/server/dal/site";
import { ArrowRightIcon } from "../icons";
import { MenuImage } from "../MenuImage";
import { offerDates } from "./PostCard";

/** Chi tiết bài: nhãn · tiêu đề · ngày · ảnh bìa · nội dung (văn bản thuần → đoạn). Gọi trong `<Suspense>`. */
export async function PostDetail({ lang, params }: { lang: Lang; params: Promise<{ slug: string }> }) {
  const t = ui[lang];
  const { slug } = await params;
  const post = await getPublicPost(slug);
  if (!post) notFound();

  const today = shopNow().date;
  const title = pick(post.titleVi, post.titleEn, lang);
  const excerpt = pick(post.excerptVi, post.excerptEn, lang);
  const body = paragraphs(pick(post.bodyVi, post.bodyEn, lang));
  const isOffer = post.type === "PROMOTION";
  const ended = isOffer && post.promoEndsOn !== null && post.promoEndsOn < today;

  return (
    <article className="mx-auto max-w-3xl">
      <Link href={newsPath(lang)} className="mb-8 inline-block text-sm font-medium text-ink-soft hover:text-ink">
        ← {t.allNews}
      </Link>
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.1em] text-brass-ink md:tracking-[0.18em]">
        {isOffer ? t.promotion : t.news}
        {post.publishedAt ? ` · ${formatShopDay(post.publishedAt, lang)}` : ""}
      </p>
      <h1 className="font-display text-4xl font-medium leading-[1.1] tracking-tight text-ink md:text-5xl">{title}</h1>
      <p className="mt-5 text-xl leading-relaxed text-ink-soft">{excerpt}</p>

      {isOffer && (
        <p
          role={ended ? "status" : undefined}
          data-offer-state={ended ? "ended" : "active"}
          className={`mt-6 border-l-2 py-1 pl-4 font-medium ${ended ? "border-ink/30 text-ink-soft" : "border-brand text-brand"}`}
        >
          {ended ? t.offerEnded : offerDates(post, lang, today)}
        </p>
      )}

      {post.coverImage && (
        <MenuImage
          image={post.coverImage}
          fallbackAlt={title}
          lang={lang}
          sizes="(min-width: 768px) 768px, 100vw"
          priority
          className="mt-10 rounded-sm"
        />
      )}

      <div className="mt-10 space-y-6 text-lg leading-8 text-ink">
        {body.map((paragraph, index) => (
          <p key={index} className="whitespace-pre-line">
            {paragraph}
          </p>
        ))}
      </div>

      <div className="mt-14 flex flex-wrap gap-x-8 gap-y-4 border-t border-line pt-8">
        <Link
          href={menuPath(lang)}
          className="inline-flex items-center gap-2 rounded-sm bg-brand px-6 py-3.5 font-medium text-paper hover:bg-brand-dark"
        >
          {t.viewMenu}
          <ArrowRightIcon width={18} height={18} />
        </Link>
        <Link href={newsPath(lang)} className="inline-flex items-center py-3.5 font-medium text-ink underline decoration-line underline-offset-[6px] hover:decoration-ink">
          {t.allNews}
        </Link>
      </div>
    </article>
  );
}

export function PostDetailFallback() {
  return <div aria-hidden="true" className="mx-auto h-[36rem] max-w-3xl bg-paper-deep/60" />;
}

/**
 * Metadata trang chi tiết bài (dùng chung vi/en). Không có bài → noindex; nội dung trang tự hiện "Không tìm thấy".
 * Lưu ý: với cacheComponents (PPR) khung trang đã gửi trước nên mã HTTP vẫn là 200 (soft 404) – giống trang món.
 */
export async function postMetadata(slug: string, lang: Lang): Promise<Metadata> {
  const post = await getPublicPost(slug);
  if (!post) return { robots: { index: false } };
  return {
    title: pick(post.titleVi, post.titleEn, lang),
    description: pick(post.excerptVi, post.excerptEn, lang),
    alternates: { languages: { vi: `/tin-tuc/${post.slug}`, en: `/en/news/${post.slug}` } },
  };
}
