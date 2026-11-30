import type { Metadata } from "next";
import { Suspense } from "react";
import { MenuView } from "@/components/public/MenuView";
import { MenuHero } from "@/components/public/MenuHero";
import { MenuVisit } from "@/components/public/MenuVisit";
import { MenuStructuredData } from "@/components/public/StructuredData";
import { menuMetadata } from "@/server/seo/menu-metadata";

export function generateMetadata(): Promise<Metadata> {
  return menuMetadata("vi");
}

export default function MenuPage() {
  return (
    <>
      <MenuHero lang="vi" />
      {/* Các tờ thực đơn đặt trên "mặt bàn" tối có đèn treo – xem .menu-table trong globals.css. */}
      <div className="menu-table">
        <div className="mx-auto max-w-6xl px-2 pb-14 sm:px-4 md:px-6 md:pb-20">
          <MenuView lang="vi" />
          <MenuVisit lang="vi" />
        </div>
      </div>
      <Suspense fallback={null}>
        <MenuStructuredData lang="vi" />
      </Suspense>
    </>
  );
}
