import type { Metadata } from "next";
import { Suspense } from "react";
import { NewsView, NewsViewFallback } from "@/components/public/news/NewsView";
import { PhotoPageHeader } from "@/components/public/PhotoPageHeader";
import { ui } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Tin tức & khuyến mãi",
  description: "Món mới, khuyến mãi và thông báo từ Phở Tài Hy.",
  alternates: { languages: { vi: "/tin-tuc", en: "/en/news" } },
};

export default function NewsPage() {
  return (
    <>
      <PhotoPageHeader page="news" eyebrow={ui.vi.siteName} title={ui.vi.newsAndOffers} intro={ui.vi.newsIntro} />
      <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
        <Suspense fallback={<NewsViewFallback />}>
          <NewsView lang="vi" />
        </Suspense>
      </div>
    </>
  );
}
