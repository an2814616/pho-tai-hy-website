import type { Metadata } from "next";
import { Suspense } from "react";
import { NewsView, NewsViewFallback } from "@/components/public/news/NewsView";
import { PhotoPageHeader } from "@/components/public/PhotoPageHeader";
import { langAlternates, ui } from "@/lib/i18n";
import { PaperSheet, TableSurface } from "@/components/public/TablePage";

export const metadata: Metadata = {
  title: "Tin tức & khuyến mãi",
  description: "Món mới, khuyến mãi và thông báo từ Phở Tài Hy.",
  alternates: langAlternates("/tin-tuc", "/en/news"),
};

export default function NewsPage() {
  return (
    <>
      <PhotoPageHeader page="news" eyebrow={ui.vi.siteName} title={ui.vi.newsAndOffers} intro={ui.vi.newsIntro} />
      <TableSurface>
        <PaperSheet>
          <Suspense fallback={<NewsViewFallback />}>
            <NewsView lang="vi" />
          </Suspense>
        </PaperSheet>
      </TableSurface>
    </>
  );
}
