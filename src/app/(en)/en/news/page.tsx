import type { Metadata } from "next";
import { Suspense } from "react";
import { NewsView, NewsViewFallback } from "@/components/public/news/NewsView";
import { PhotoPageHeader } from "@/components/public/PhotoPageHeader";
import { langAlternates, ui } from "@/lib/i18n";
import { PaperSheet, TableSurface } from "@/components/public/TablePage";

export const metadata: Metadata = {
  title: "News & offers",
  description: "New dishes, offers and announcements from Phở Tài Hy.",
  alternates: langAlternates("en", "/tin-tuc", "/en/news"),
};

export default function NewsPage() {
  return (
    <>
      <PhotoPageHeader page="news" eyebrow={ui.en.siteName} title={ui.en.newsAndOffers} intro={ui.en.newsIntro} />
      <TableSurface>
        <PaperSheet>
          <Suspense fallback={<NewsViewFallback />}>
            <NewsView lang="en" />
          </Suspense>
        </PaperSheet>
      </TableSurface>
    </>
  );
}
