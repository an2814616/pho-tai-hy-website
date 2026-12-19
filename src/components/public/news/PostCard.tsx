import Link from "next/link";
import { formatShopDay } from "@/lib/hours";
import { pick, postPath, ui, type Lang } from "@/lib/i18n";
import { PHONE_FULL_WIDTH } from "@/lib/media";
import type { PublicPost } from "@/server/dal/posts";
import { MenuImage } from "../MenuImage";

/** "Đến hết 30/11/2026" / "Từ 01/12/2026 · đến hết 31/12/2026" (ngày theo giờ VN). */
export function offerDates(post: Pick<PublicPost, "promoStartsOn" | "promoEndsOn">, lang: Lang, today: string): string {
  const t = ui[lang];
  const parts: string[] = [];
  const day = (iso: string) => formatShopDay(new Date(`${iso}T00:00:00Z`), lang);
  if (post.promoStartsOn && post.promoStartsOn > today) parts.push(`${t.validFrom} ${day(post.promoStartsOn)}`);
  if (post.promoEndsOn) parts.push(`${t.validUntil.toLowerCase()} ${day(post.promoEndsOn)}`);
  const text = parts.join(" · ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Thẻ bài: ảnh bìa (nếu có, sát mép trên) · nhãn · tiêu đề serif · tóm tắt · ngày. Cả thẻ bấm được.
 * Thẻ trắng nổi (shadow-card); chạm → lún nhẹ; desktop rê chuột → nhấc lên + ảnh phóng nhẹ.
 * Khuyến mãi: vạch đỏ trên mép thẻ. Dùng chung trang chủ và /tin-tuc.
 */
export function PostCard({
  post,
  lang,
  today,
  tone = "light",
}: {
  post: PublicPost;
  lang: Lang;
  today: string;
  tone?: "light" | "offer";
}) {
  const t = ui[lang];
  const title = pick(post.titleVi, post.titleEn, lang);
  const excerpt = pick(post.excerptVi, post.excerptEn, lang);
  const isOffer = post.type === "PROMOTION";
  const upcoming = isOffer && post.promoStartsOn !== null && post.promoStartsOn > today;

  return (
    <article
      className={`reveal group relative flex h-full flex-col overflow-hidden rounded-lg bg-card shadow-card ring-1 ring-paper/10 transition-[translate,scale,box-shadow] duration-200 has-[a:active]:scale-[0.985] md:hover:-translate-y-1 md:hover:shadow-lift ${
        tone === "offer" ? "before:absolute before:inset-x-0 before:top-0 before:z-10 before:h-1 before:bg-brand" : ""
      }`}
    >
      {post.coverImage && (
        <div className="overflow-hidden">
          <MenuImage
            image={post.coverImage}
            fallbackAlt={title}
            lang={lang}
            sizes={`(min-width: 1024px) 33vw, (min-width: 640px) 50vw, ${PHONE_FULL_WIDTH}`}
            className="transition-[scale] duration-500 md:group-hover:scale-105"
          />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.1em] text-brass-light md:tracking-[0.16em]">
        {isOffer ? (upcoming ? t.startsSoon : t.promotion) : post.publishedAt ? formatShopDay(post.publishedAt, lang) : t.news}
      </p>
      <h3 className="font-display text-2xl font-medium leading-snug text-paper">
        <Link href={postPath(lang, post.slug)} className="after:absolute after:inset-0 group-hover:underline group-hover:underline-offset-4">
          {title}
        </Link>
      </h3>
      <p className="mt-2 line-clamp-3 text-paper/75">{excerpt}</p>
      {isOffer && (post.promoEndsOn || post.promoStartsOn) && (
        <p className="mt-auto pt-4 text-sm font-medium text-brass-light">{offerDates(post, lang, today)}</p>
      )}
      </div>
    </article>
  );
}
