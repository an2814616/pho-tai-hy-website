import type { Metadata } from "next";
import { Suspense } from "react";
import { HomeView, HomeViewFallback } from "@/components/public/home/HomeView";
import { getSiteSetting } from "@/server/dal/site";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteSetting();
  return {
    title: { absolute: "Phở Tài Hy – Phở bò gia truyền" },
    description: site?.seoDescriptionVi ?? site?.heroTextVi ?? undefined,
    alternates: { languages: { vi: "/", en: "/en" } },
  };
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeViewFallback />}>
      <HomeView lang="vi" />
    </Suspense>
  );
}
