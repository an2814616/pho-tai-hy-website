import type { Metadata } from "next";
import { Suspense } from "react";
import { MenuView, MenuViewFallback } from "@/components/public/MenuView";
import { PageHeader } from "@/components/public/PageHeader";
import { MenuStructuredData } from "@/components/public/StructuredData";
import { ui } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Thực đơn",
  description: "Thực đơn và giá các món phở, súp tủy tại Phở Tài Hy.",
  alternates: { languages: { vi: "/thuc-don", en: "/en/menu" } },
};

export default function MenuPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <PageHeader eyebrow={ui.vi.siteName} title={ui.vi.menu} />
      <Suspense fallback={<MenuViewFallback lang="vi" />}>
        <MenuView lang="vi" />
      </Suspense>
      <Suspense fallback={null}>
        <MenuStructuredData lang="vi" />
      </Suspense>
    </div>
  );
}
