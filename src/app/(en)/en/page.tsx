import { langAlternates } from "@/lib/i18n";
import type { Metadata } from "next";
import { Suspense } from "react";
import { HomeView } from "@/components/public/home/HomeView";
import { RestaurantStructuredData } from "@/components/public/StructuredData";
import { getSiteSetting } from "@/server/dal/site";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteSetting();
  return {
    title: { absolute: "Phở Tài Hy – Family-recipe beef pho in Can Tho" },
    description: site?.seoDescriptionEn ?? site?.heroTextEn ?? undefined,
    alternates: langAlternates("en", "/", "/en"),
  };
}

export default function EnglishHomePage() {
  return (
    <>
      <HomeView lang="en" />
      <Suspense fallback={null}>
        <RestaurantStructuredData lang="en" />
      </Suspense>
    </>
  );
}
