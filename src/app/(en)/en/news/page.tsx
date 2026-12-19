import type { Metadata } from "next";
import { NewsView } from "@/components/public/news/NewsView";
import { PhotoPageHeader } from "@/components/public/PhotoPageHeader";
import { langAlternates, ui } from "@/lib/i18n";
import { PageBody, TableSurface } from "@/components/public/TablePage";

export const metadata: Metadata = {
  title: "News & stories about beef pho in Can Tho",
  description: "New dishes, offers and stories about beef pho and beef cuts from Phở Tài Hy, a beef pho restaurant in Can Tho, Vietnam.",
  alternates: langAlternates("en", "/tin-tuc", "/en/news"),
};

export default function NewsPage() {
  return (
    <>
      <PhotoPageHeader page="news" eyebrow={ui.en.siteName} title={ui.en.newsAndOffers} intro={ui.en.newsIntro} />
      <TableSurface>
        <PageBody>
          <NewsView lang="en" />
        </PageBody>
      </TableSurface>
    </>
  );
}
