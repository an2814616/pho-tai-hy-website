import { langAlternates } from "@/lib/i18n";
import type { Metadata } from "next";
import { Suspense } from "react";
import { HomeView } from "@/components/public/home/HomeView";
import { RestaurantStructuredData, WebSiteStructuredData } from "@/components/public/StructuredData";
import { getSiteSetting } from "@/server/dal/site";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteSetting();
  return {
    title: { absolute: "Phở Tài Hy – Phở bò gia truyền tại Cần Thơ" },
    description: site?.seoDescriptionVi ?? site?.heroTextVi ?? undefined,
    alternates: langAlternates("vi", "/", "/en"),
  };
}

export default function HomePage() {
  return (
    <>
      <HomeView lang="vi" />
      <WebSiteStructuredData lang="vi" />
      <Suspense fallback={null}>
        <RestaurantStructuredData lang="vi" />
      </Suspense>
    </>
  );
}
