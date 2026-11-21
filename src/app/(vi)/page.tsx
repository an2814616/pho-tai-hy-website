import { langAlternates } from "@/lib/i18n";
import type { Metadata } from "next";
import { Suspense } from "react";
import { HomeView, HomeViewFallback } from "@/components/public/home/HomeView";
import { RestaurantStructuredData } from "@/components/public/StructuredData";
import { getSiteSetting } from "@/server/dal/site";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteSetting();
  return {
    title: { absolute: "Phở Tài Hy – Phở bò gia truyền" },
    description: site?.seoDescriptionVi ?? site?.heroTextVi ?? undefined,
    alternates: langAlternates("/", "/en"),
  };
}

export default function HomePage() {
  return (
    <>
      <Suspense fallback={<HomeViewFallback />}>
        <HomeView lang="vi" />
      </Suspense>
      <Suspense fallback={null}>
        <RestaurantStructuredData lang="vi" />
      </Suspense>
    </>
  );
}
