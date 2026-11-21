import type { Metadata } from "next";
import { Suspense } from "react";
import { AboutHeader, AboutView, AboutViewFallback, aboutAlternates } from "@/components/public/AboutView";
import { getSiteSetting, paragraphs } from "@/server/dal/site";
import { PaperSheet, TableSurface } from "@/components/public/TablePage";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteSetting();
  const story = site ? paragraphs(site.storyEn ?? site.storyVi)[0] : undefined;
  return {
    title: "About",
    description: site?.seoDescriptionEn ?? story?.slice(0, 160),
    alternates: aboutAlternates(),
  };
}

export default function EnglishAboutPage() {
  return (
    <>
      <AboutHeader lang="en" />
      <TableSurface>
        <PaperSheet>
          <Suspense fallback={<AboutViewFallback />}>
            <AboutView lang="en" />
          </Suspense>
        </PaperSheet>
      </TableSurface>
    </>
  );
}
