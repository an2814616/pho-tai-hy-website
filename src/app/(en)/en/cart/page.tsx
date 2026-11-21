import type { Metadata } from "next";
import { Suspense } from "react";
import { CartPage, CartPageFallback } from "@/components/public/cart/CartPage";
import { PageHeader } from "@/components/public/PageHeader";
import { langAlternates, ui } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";
import { PaperSheet, TableSurface } from "@/components/public/TablePage";

export const metadata: Metadata = {
  title: "Cart",
  robots: { index: false, follow: false },
  alternates: langAlternates("/gio-hang", "/en/cart"),
};

export default function EnglishCartRoute() {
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
