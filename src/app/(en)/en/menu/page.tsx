import type { Metadata } from "next";
import { Suspense } from "react";
import { MenuView, MenuViewFallback } from "@/components/public/MenuView";
import { PhotoPageHeader } from "@/components/public/PhotoPageHeader";
import { ui } from "@/lib/i18n";
import { MenuStructuredData } from "@/components/public/StructuredData";

export const metadata: Metadata = {
  title: "Menu",
  description: "Menu and prices of pho and bone-marrow soup at Phở Tài Hy.",
  alternates: { languages: { vi: "/thuc-don", en: "/en/menu" } },
};

export default function EnglishMenuPage() {
  return (
    <>
      <PhotoPageHeader page="menu" eyebrow={ui.en.siteName} title={ui.en.menu} fadeTo="table" />
      {/* Cuốn thực đơn đặt trên "mặt bàn" tối có đèn treo – xem .menu-table trong globals.css. */}
      <div className="menu-table">
        <div className="mx-auto max-w-6xl px-4 pb-14 md:px-6 md:pb-20">
          <Suspense fallback={<MenuViewFallback lang="en" />}>
            <MenuView lang="en" />
          </Suspense>
        </div>
      </div>
      <Suspense fallback={null}>
        <MenuStructuredData lang="en" />
      </Suspense>
    </>
  );
}
