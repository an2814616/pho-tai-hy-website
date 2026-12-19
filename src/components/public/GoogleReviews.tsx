import { googlePlaceRef } from "@/lib/branch-links";
import type { Lang } from "@/lib/i18n";
import type { PublicBranch } from "@/server/dal/branch";
import { getSiteSetting } from "@/server/dal/site";
import { ArrowRightIcon } from "./icons";

const TEXT = {
  vi: {
    kicker: "Đánh giá trên Google",
    title: "Khách nói gì về quán?",
    note: "Điểm sao và số lượt đánh giá hiện trực tiếp từ Google Maps.",
    frame: "Phở Tài Hy trên Google Maps: điểm sao, số lượt đánh giá và bản đồ",
    read: "Đọc đánh giá",
    write: "Viết đánh giá",
  },
  en: {
    kicker: "Google reviews",
    title: "What our guests say",
    note: "The rating and review count come live from Google Maps.",
    frame: "Phở Tài Hy on Google Maps: rating, review count and map",
    read: "Read the reviews",
    write: "Write a review",
  },
} as const;

/**
 * Điểm sao + số lượt đánh giá **thật, luôn mới**: khung nhúng chính thức của Google Maps (miễn phí, không cần API key) –
 * Google tự vẽ thẻ "4,8 ★ (640)". Không chép số vào code / CMS và không khai `aggregateRating` trong JSON-LD
 * (Google cấm tự khai điểm đánh giá lấy từ nơi khác).
 * Google chỉ hiện thẻ sao khi khung rộng từ 400px → điện thoại vẽ khung rộng 125% rồi thu 80%; khung rộng thì phóng
 * to để điểm sao nổi hơn (`.google-frame` trong globals.css). `loading="lazy"`: lướt gần tới mới tải.
 * Link Google Maps trong CMS không có mã địa điểm → cả khối ẩn.
 */
export async function GoogleReviews({ branch, lang, id }: { branch: PublicBranch; lang: Lang; id: string }) {
  const place = googlePlaceRef(branch, lang);
  if (!place) return null;
  const site = await getSiteSetting();
  const t = TEXT[lang];
  const button =
    "inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-sm px-5 font-medium transition-[background-color,scale] duration-150 active:scale-[0.97] sm:flex-none";

  return (
    <section aria-labelledby={id} className="rounded-xl bg-card p-4 shadow-card ring-1 ring-brass/50 sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass-light">{t.kicker}</p>
      <h2 id={id} className="mt-1 font-display text-3xl font-medium leading-tight text-paper">
        {t.title}
      </h2>
      <div className="google-frame mt-4 rounded-lg ring-1 ring-paper/15">
        <iframe src={place.embedUrl} title={t.frame} loading="lazy" allowFullScreen />
      </div>
      <p className="mt-3 text-sm text-paper/75">{t.note}</p>
      <div className="mt-4 flex flex-wrap gap-2.5">
        <a href={place.reviewsUrl} target="_blank" rel="noopener noreferrer" className={`${button} bg-brand text-paper hover:bg-brand-dark`}>
          {t.read}
          <ArrowRightIcon width={18} height={18} />
        </a>
        {site?.googleReviewUrl && (
          <a
            href={site.googleReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${button} text-paper ring-1 ring-paper/25 hover:bg-paper/10`}
          >
            {t.write}
          </a>
        )}
      </div>
    </section>
  );
}
