import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderConfirmation, OrderConfirmationFallback } from "@/components/public/cart/OrderConfirmation";
import { PageHeader } from "@/components/public/PageHeader";
import { ui } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
};

export default function EnglishOrderRoute({ params }: PageProps<"/en/order/[code]">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <PageHeader eyebrow={ui.en.siteName} title={orderUi.en.orderTitle} />
      <Suspense fallback={<OrderConfirmationFallback lang="en" />}>
        <OrderConfirmation params={params} lang="en" />
      </Suspense>
    </div>
  );
}
