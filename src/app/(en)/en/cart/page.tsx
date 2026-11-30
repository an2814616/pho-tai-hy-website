import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CartPage, CartPageFallback } from "@/components/public/cart/CartPage";
import { PageHeader } from "@/components/public/PageHeader";
import { langAlternates, ui } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";
import { PaperSheet, TableSurface } from "@/components/public/TablePage";
import { getOrderingSettings } from "@/server/dal/site";

export const metadata: Metadata = {
  title: "Cart",
  robots: { index: false, follow: false },
  alternates: langAlternates("en", "/gio-hang", "/en/cart"),
};

export default async function EnglishCartRoute() {
  // Tắt nhận đơn trong CMS = web chỉ giới thiệu → trang này không tồn tại (404), không lộ giỏ / theo dõi đơn.
  if (!(await getOrderingSettings()).orderingEnabled) notFound();

  return (
    <TableSurface>
      <PageHeader eyebrow={ui.en.siteName} title={orderUi.en.cartTitle} intro={orderUi.en.cartIntro} />
      <PaperSheet>
        <Suspense fallback={<CartPageFallback lang="en" />}>
          <CartPage lang="en" />
        </Suspense>
      </PaperSheet>
    </TableSurface>
  );
}
