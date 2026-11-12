import type { Metadata } from "next";
import { Suspense } from "react";
import { MenuView, MenuViewFallback } from "@/components/public/MenuView";
import { ui } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Thực đơn",
  description: "Thực đơn và giá các món phở, súp tủy tại Phở Tài Hy.",
  alternates: { languages: { vi: "/thuc-don", en: "/en/menu" } },
};

export default function MenuPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-bold tracking-tight text-stone-900">{ui.vi.menu}</h1>
      <Suspense fallback={<MenuViewFallback lang="vi" />}>
        <MenuView lang="vi" />
      </Suspense>
    </div>
  );
}
