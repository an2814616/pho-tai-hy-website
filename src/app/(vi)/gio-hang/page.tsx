import type { Metadata } from "next";
import { Suspense } from "react";
import { CartPage, CartPageFallback } from "@/components/public/cart/CartPage";
import { PageHeader } from "@/components/public/PageHeader";
import { langAlternates, ui } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";
import { PaperSheet, TableSurface } from "@/components/public/TablePage";

export const metadata: Metadata = {
  title: "Giỏ hàng",
  robots: { index: false, follow: false },
  alternates: langAlternates("/gio-hang", "/en/cart"),
};

export default function CartRoute() {
  return (
    <TableSurface>
      <PageHeader eyebrow={ui.vi.siteName} title={orderUi.vi.cartTitle} intro={orderUi.vi.cartIntro} />
      <PaperSheet>
        <Suspense fallback={<CartPageFallback lang="vi" />}>
          <CartPage lang="vi" />
        </Suspense>
      </PaperSheet>
    </TableSurface>
  );
}
