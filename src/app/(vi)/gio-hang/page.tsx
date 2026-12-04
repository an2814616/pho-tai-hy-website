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
  title: "Giỏ hàng",
  robots: { index: false, follow: false },
  alternates: langAlternates("vi", "/gio-hang", "/en/cart"),
};

export default async function CartRoute() {
  // Tắt nhận đơn trong CMS = web chỉ giới thiệu → trang này không tồn tại (404), không lộ giỏ / theo dõi đơn.
  if (!(await getOrderingSettings()).orderingEnabled) notFound();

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
