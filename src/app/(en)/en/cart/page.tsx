import type { Metadata } from "next";
import { Suspense } from "react";
import { CartPage, CartPageFallback } from "@/components/public/cart/CartPage";
import { PageHeader } from "@/components/public/PageHeader";
import { ui } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";

export const metadata: Metadata = {
  title: "Cart",
  robots: { index: false, follow: false },
  alternates: { languages: { vi: "/gio-hang", en: "/en/cart" } },
};

export default function EnglishCartRoute() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <PageHeader eyebrow={ui.en.siteName} title={orderUi.en.cartTitle} intro={orderUi.en.cartIntro} />
      <Suspense fallback={<CartPageFallback lang="en" />}>
        <CartPage lang="en" />
      </Suspense>
    </div>
  );
}
