import type { Metadata } from "next";
import { Suspense } from "react";
import { AboutHeader, AboutView, AboutViewFallback, aboutAlternates } from "@/components/public/AboutView";
import { getSiteSetting, paragraphs } from "@/server/dal/site";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteSetting();
  const story = site ? paragraphs(site.storyVi ?? site.storyVi)[0] : undefined;
  return {
    title: "Giới thiệu",
    description: site?.seoDescriptionVi ?? story?.slice(0, 160),
    alternates: aboutAlternates(),
  };
}

export default function AboutPage() {
  return (
    <>
      <AboutHeader lang="vi" />
      <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
        <Suspense fallback={<AboutViewFallback />}>
          <AboutView lang="vi" />
        </Suspense>
      </div>
    </>
  );
}
