"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { formatPrice, pick, ui, type Lang } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";
import type { DeliveryPricing } from "@/lib/order-pricing";
import { AddToCartButton } from "./AddToCartButton";
import { setQuantity, useCart } from "./cart-store";
import { CheckoutForm, type CheckoutLine } from "./CheckoutForm";

export type CatalogEntry = { nameVi: string; nameEn: string | null; price: number; isAvailable: boolean };

const noop = () => () => {};
/** true sau khi hydrate – tránh nháy "Giỏ trống" trước khi đọc được localStorage. */
function useHydrated(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}

/**
 * Danh sách món trong giỏ, đối chiếu với thực đơn hiện tại (`catalog` từ DB):
 * món đã ẩn / hết → gạch, không tính tiền, không gửi; tên/giá trong giỏ được đồng bộ theo DB.
 */
export function CartView({
  lang,
  catalog,
  isOpen,
  statusText,
  slots,
  deliveryEnabled,
  deliveryNote,
  pricing,
  shopLocation,
  shopLabel,
  menuHref,
}: {
  lang: Lang;
  catalog: Record<string, CatalogEntry>;
  isOpen: boolean;
  statusText: string;
  slots: string[];
  deliveryEnabled: boolean;
  deliveryNote: string | null;
  pricing: DeliveryPricing;
  shopLocation: { lat: number; lng: number } | null;
  shopLabel: string;
  menuHref: string;
}) {
  const t = orderUi[lang];
  const cart = useCart();
  const hydrated = useHydrated();

  // Đồng bộ tên/giá trong giỏ (dùng cho dải "Xem giỏ" và header) theo thực đơn hiện tại.
  useEffect(() => {
    for (const line of cart) {
      const entry = catalog[line.slug];
      if (entry?.isAvailable && (entry.price !== line.price || entry.nameVi !== line.nameVi || entry.nameEn !== line.nameEn)) {
        setQuantity({ slug: line.slug, nameVi: entry.nameVi, nameEn: entry.nameEn, price: entry.price }, line.qty);
      }
    }
  }, [cart, catalog]);

  if (!hydrated) {
    return (
      <p role="status" className="py-12 text-center text-ink-soft">
        {ui[lang].loading}
      </p>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="space-y-5">
        <p className="text-lg text-ink-soft">{t.cartEmpty}</p>
        <Link
          href={menuHref}
          className="inline-flex min-h-11 items-center rounded-sm bg-brand px-5 font-medium text-paper hover:bg-brand-dark"
        >
          {t.browseMenu}
        </Link>
      </div>
    );
  }

  const available: CheckoutLine[] = [];
  for (const line of cart) {
    const entry = catalog[line.slug];
    if (entry?.isAvailable) available.push({ slug: line.slug, qty: line.qty, price: entry.price });
  }
  const subtotal = available.reduce((sum, line) => sum + line.price * line.qty, 0);

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_minmax(0,28rem)]">
      <section aria-labelledby="cart-items">
        <h2 id="cart-items" className="sr-only">
          {t.items}
        </h2>
        <ul className="divide-y divide-line border-y border-line">
          {cart.map((line) => {
            const entry = catalog[line.slug];
            const ok = Boolean(entry?.isAvailable);
            const name = pick(entry?.nameVi ?? line.nameVi, entry ? entry.nameEn : line.nameEn, lang);
            const price = entry?.price ?? line.price;
            return (
              <li key={line.slug} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
                <div className="min-w-0 flex-1 basis-48">
                  <p className={`font-display text-xl ${ok ? "text-ink" : "text-ink-soft line-through"}`}>{name}</p>
                  {ok ? (
                    <p className="text-sm tabular-nums text-ink-soft">{formatPrice(price, lang)}</p>
                  ) : (
                    <p className="text-sm font-medium text-brand">{t.unavailable}</p>
                  )}
                </div>
                {ok ? (
                  <>
                    <AddToCartButton
                      product={{ slug: line.slug, nameVi: entry!.nameVi, nameEn: entry!.nameEn, price }}
                      lang={lang}
                    />
                    <p className="w-28 text-right font-semibold tabular-nums text-ink">
                      {formatPrice(price * line.qty, lang)}
                    </p>
                  </>
                ) : null}
                <button
                  type="button"
                  onClick={() => setQuantity({ slug: line.slug, nameVi: line.nameVi, nameEn: line.nameEn, price }, 0)}
                  aria-label={`${t.removeItem} ${name}`}
                  className="min-h-11 px-2 text-sm text-ink-soft underline underline-offset-4 hover:text-brand"
                >
                  {t.remove}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-5 flex items-baseline justify-between gap-4">
          <p className="text-lg font-medium text-ink">{t.subtotal}</p>
          <p className="text-2xl font-semibold tabular-nums text-brand">{formatPrice(subtotal, lang)}</p>
        </div>
      </section>

      <section aria-labelledby="checkout" className="rounded-sm border border-line bg-white/70 p-5 md:p-6">
        <h2 id="checkout" className="mb-1 font-display text-2xl font-medium text-ink">
          {t.yourInfo}
        </h2>
        <p className={`mb-5 text-sm font-medium ${isOpen ? "text-ink-soft" : "text-brand"}`}>{statusText}</p>
        {isOpen ? (
          <CheckoutForm
            lang={lang}
            lines={available}
            slots={slots}
            deliveryEnabled={deliveryEnabled}
            deliveryNote={deliveryNote}
            pricing={pricing}
            shopLocation={shopLocation}
            shopLabel={shopLabel}
          />
        ) : (
          <p className="text-ink-soft">{t.shopClosed}</p>
        )}
      </section>
    </div>
  );
}
