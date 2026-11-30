import type { Metadata } from "next";
import { Suspense } from "react";
import { NewsView, NewsViewFallback } from "@/components/public/news/NewsView";
import { PhotoPageHeader } from "@/components/public/PhotoPageHeader";
import { BreadcrumbStructuredData } from "@/components/public/StructuredData";
import { langAlternates, newsPath, ui } from "@/lib/i18n";
import { PaperSheet, TableSurface } from "@/components/public/TablePage";

export const metadata: Metadata = {
  title: "Tin tức & chuyện về phở bò, thịt bò",
  description: "Món mới, khuyến mãi và những bài viết về phở bò, các phần thịt bò từ Phở Tài Hy – quán phở bò tại Cần Thơ.",
  alternates: langAlternates("vi", "/tin-tuc", "/en/news"),
};

export default function NewsPage() {
  return (
    <>
      <BreadcrumbStructuredData lang="vi" name={ui.vi.newsAndOffers} path={newsPath("vi")} />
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
