import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderConfirmation, OrderConfirmationFallback } from "@/components/public/cart/OrderConfirmation";
import { PageHeader } from "@/components/public/PageHeader";
import { ui } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";

export const metadata: Metadata = {
  title: "Đơn hàng",
  robots: { index: false, follow: false },
};

export default function OrderRoute({ params }: PageProps<"/dat-hang/[code]">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <PageHeader eyebrow={ui.vi.siteName} title={orderUi.vi.orderTitle} />
      <Suspense fallback={<OrderConfirmationFallback lang="vi" />}>
        <OrderConfirmation params={params} lang="vi" />
      </Suspense>
    </div>
  );
}
