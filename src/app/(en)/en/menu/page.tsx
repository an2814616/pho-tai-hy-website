import type { Metadata } from "next";
import { Suspense } from "react";
import { MenuView, MenuViewFallback } from "@/components/public/MenuView";
import { PageHeader } from "@/components/public/PageHeader";
import { MenuStructuredData } from "@/components/public/StructuredData";
import { ui } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Menu",
  description: "Menu and prices of pho and bone-marrow soup at Phở Tài Hy.",
  alternates: { languages: { vi: "/thuc-don", en: "/en/menu" } },
};

export default function EnglishMenuPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <PageHeader eyebrow={ui.en.siteName} title={ui.en.menu} />
      <Suspense fallback={<MenuViewFallback lang="en" />}>
        <MenuView lang="en" />
      </Suspense>
      <Suspense fallback={null}>
        <MenuStructuredData lang="en" />
      </Suspense>
    </div>
  );
}
