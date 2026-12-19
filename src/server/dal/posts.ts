import type { Prisma } from "@/generated/prisma/client";
import { titleMentionsDish } from "@/lib/dish-seo";
import { shopNow } from "@/lib/hours";
import type { MediaImage } from "@/lib/media";
import { db } from "@/server/db";
import { cachePublicContent, cacheTimedContent } from "@/server/public-cache";

export type PublicPost = {
  id: string;
  type: "NEWS" | "PROMOTION";
  slug: string;
  titleVi: string;
  titleEn: string | null;
  excerptVi: string;
  excerptEn: string | null;
  publishedAt: Date | null;
  /** "YYYY-MM-DD" (giờ VN) */
  promoStartsOn: string | null;
  promoEndsOn: string | null;
  coverImage: MediaImage | null;
};

export type PublicPostDetail = PublicPost & { bodyVi: string; bodyEn: string | null; updatedAt: Date };

const cardSelect = {
  id: true,
  type: true,
  slug: true,
  titleVi: true,
  titleEn: true,
  excerptVi: true,
  excerptEn: true,
  publishedAt: true,
  promoStartsOn: true,
  promoEndsOn: true,
  coverImage: { select: { storageKey: true, widths: true, width: true, height: true, altVi: true, altEn: true } },
} as const;

const isoDay = (date: Date | null) => (date ? date.toISOString().slice(0, 10) : null);

function toPublic<T extends { promoStartsOn: Date | null; promoEndsOn: Date | null }>(post: T) {
  return { ...post, promoStartsOn: isoDay(post.promoStartsOn), promoEndsOn: isoDay(post.promoEndsOn) };
}

/** Đã đăng và tới giờ đăng (bài hẹn giờ chưa tới giờ thì chưa hiện). */
function publishedWhere(now: Date): Prisma.PostWhereInput {
  return { status: "PUBLISHED", publishedAt: { lte: now } };
}

/** Khuyến mãi còn hạn (chưa qua ngày kết thúc theo giờ VN). */
function notExpired(today: string): Prisma.PostWhereInput {
  return { OR: [{ type: "NEWS" }, { promoEndsOn: { gte: new Date(`${today}T00:00:00Z`) } }] };
}

/** Khuyến mãi đang diễn ra hôm nay (đã bắt đầu, chưa kết thúc). */
export function isOfferRunning(post: Pick<PublicPost, "promoStartsOn" | "promoEndsOn">, today: string): boolean {
  return (!post.promoStartsOn || post.promoStartsOn <= today) && (!post.promoEndsOn || post.promoEndsOn >= today);
}

/**
 * Trang Tin tức: khuyến mãi còn hạn (đang và sắp diễn ra) + tin tức mới nhất.
 * Khuyến mãi đã hết hạn tự ẩn. Có cache ngắn (cacheTimedContent) để danh sách nằm sẵn trong HTML.
 */
export async function getNewsPage(limit = 30): Promise<{ today: string; offers: PublicPost[]; news: PublicPost[] }> {
  "use cache";
  cacheTimedContent();
  const now = new Date();
  const today = shopNow(now).date;
  const [offers, news] = await Promise.all([
    db.post.findMany({
      where: { ...publishedWhere(now), type: "PROMOTION", ...notExpired(today) },
      orderBy: [{ promoEndsOn: "asc" }, { publishedAt: "desc" }],
      take: 12,
      select: cardSelect,
    }),
    db.post.findMany({
      where: { ...publishedWhere(now), type: "NEWS" },
      orderBy: { publishedAt: "desc" },
      take: limit,
      select: cardSelect,
    }),
  ]);
  return { today, offers: offers.map(toPublic), news: news.map(toPublic) };
}

/** Tin tức có tiêu đề nhắc tới món (vd. "Lõi Rùa Bò là gì?" cho Phở Lõi Rùa), mới nhất trước. Có cache như nội dung CMS. */
export async function getPostsAboutDish(dishNameVi: string, limit = 3) {
  "use cache";
  cachePublicContent();
  const posts = await db.post.findMany({
    where: { ...publishedWhere(new Date()), type: "NEWS" },
    orderBy: { publishedAt: "desc" },
    select: { slug: true, titleVi: true, titleEn: true },
  });
  return posts.filter((post) => titleMentionsDish(post.titleVi, dishNameVi)).slice(0, limit);
}

/** Trang chủ: tối đa 3 khuyến mãi đang diễn ra + 3 tin mới nhất. */
export async function getHomePosts(): Promise<{ offers: PublicPost[]; news: PublicPost[] }> {
  const { today, offers, news } = await getNewsPage(3);
  return { offers: offers.filter((o) => isOfferRunning(o, today)).slice(0, 3), news };
}

/**
 * Một bài theo slug (đã đăng, tới giờ đăng). Khuyến mãi đã hết hạn vẫn mở được (link cũ trên Zalo/Facebook)
 * nhưng trang hiện "đã kết thúc" (so với `today`, ngày giờ VN). Có cache ngắn để bài nằm sẵn trong HTML.
 */
export async function getPublicPost(slug: string): Promise<(PublicPostDetail & { today: string }) | null> {
  "use cache";
  cacheTimedContent();
  const now = new Date();
  const post = await db.post.findFirst({
    where: { slug, ...publishedWhere(now) },
    select: { ...cardSelect, bodyVi: true, bodyEn: true, updatedAt: true },
  });
  return post ? { ...toPublic(post), today: shopNow(now).date } : null;
}

/** Slug các bài đang công khai, cho `generateStaticParams` (chưa có bài → một slug không tồn tại vì Cache Components đòi ít nhất một). */
export async function getPostStaticParams(): Promise<{ slug: string }[]> {
  "use cache";
  cacheTimedContent();
  const posts = await db.post.findMany({ where: publishedWhere(new Date()), select: { slug: true } });
  return posts.length > 0 ? posts : [{ slug: "chua-co-bai" }];
}
