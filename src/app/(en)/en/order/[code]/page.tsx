import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrderConfirmation, OrderConfirmationFallback } from "@/components/public/cart/OrderConfirmation";
import { PageHeader } from "@/components/public/PageHeader";
import { ui } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";
import { PaperSheet, TableSurface } from "@/components/public/TablePage";
import { getOrderingSettings } from "@/server/dal/site";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
};

export default async function EnglishOrderRoute({ params }: PageProps<"/en/order/[code]">) {
  // Tắt nhận đơn trong CMS = web chỉ giới thiệu → trang này không tồn tại (404), không lộ giỏ / theo dõi đơn.
  if (!(await getOrderingSettings()).orderingEnabled) notFound();

  return (
    <TableSurface>
      <PageHeader eyebrow={ui.en.siteName} title={orderUi.en.orderTitle} />
      <PaperSheet>
        <Suspense fallback={<OrderConfirmationFallback lang="en" />}>
          <OrderConfirmation params={params} lang="en" />
        </Suspense>
      </PaperSheet>
    </TableSurface>
  );
}
