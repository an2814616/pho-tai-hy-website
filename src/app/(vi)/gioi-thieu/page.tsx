import type { Metadata } from "next";
import { AboutHeader, AboutView, aboutAlternates } from "@/components/public/AboutView";
import { BreadcrumbStructuredData } from "@/components/public/StructuredData";
import { aboutPath, ui } from "@/lib/i18n";
import { metaText } from "@/lib/post-body";
import { getSiteSetting, paragraphs } from "@/server/dal/site";
import { PageBody, TableSurface } from "@/components/public/TablePage";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteSetting();
  const story = site ? paragraphs(site.storyVi).join("\n") : undefined;
  return {
    title: "Giới thiệu quán phở bò gia truyền tại Cần Thơ",
    // Không dùng lại mô tả của trang chủ – mỗi trang một mô tả riêng.
    description: story ? metaText(story) : (site?.seoDescriptionVi ?? undefined),
    alternates: aboutAlternates("vi"),
  };
}

export default function AboutPage() {
  return (
    <>
      <BreadcrumbStructuredData lang="vi" name={ui.vi.about} path={aboutPath("vi")} />
      <AboutHeader lang="vi" />
      <TableSurface>
        <PageBody>
          <AboutView lang="vi" />
        </PageBody>
      </TableSurface>
    </>
  );
}
