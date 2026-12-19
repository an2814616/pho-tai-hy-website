import type { Metadata } from "next";
import { AboutHeader, AboutView, aboutAlternates } from "@/components/public/AboutView";
import { metaText } from "@/lib/post-body";
import { getSiteSetting, paragraphs } from "@/server/dal/site";
import { PageBody, TableSurface } from "@/components/public/TablePage";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteSetting();
  const story = site?.storyEn ? paragraphs(site.storyEn).join("\n") : undefined;
  return {
    title: "About our beef pho restaurant in Can Tho",
    // Không dùng lại mô tả của trang chủ – mỗi trang một mô tả riêng.
    description: story ? metaText(story) : (site?.seoDescriptionEn ?? undefined),
    alternates: aboutAlternates("en"),
  };
}

export default function EnglishAboutPage() {
  return (
    <>
      <AboutHeader lang="en" />
      <TableSurface>
        <PageBody>
          <AboutView lang="en" />
        </PageBody>
      </TableSurface>
    </>
  );
}
