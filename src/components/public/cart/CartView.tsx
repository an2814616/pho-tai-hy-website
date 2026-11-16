"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { formatPrice, pick, ui, type Lang } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";
import type { DeliveryPricing } from "@/lib/order-pricing";
import { ArrowRightIcon, BowlMotif, TrashIcon } from "../icons";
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
      <div
        className="paper-grain mx-auto flex max-w-md flex-col items-center rounded-lg bg-white px-6 py-10 text-center shadow-card ring-1 ring-ink/5"
        data-cart-empty
      >
        <BowlMotif className="steam-rise w-24 text-brand/70" />
        <p className="mt-4 font-display text-2xl font-medium text-ink">{t.cartEmpty}</p>
        <p className="mt-2 text-ink-soft">{t.cartEmptyHint}</p>
        <Link
          href={menuHref}
          className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-sm bg-brand px-6 font-medium text-paper shadow-card transition-[background-color,scale] duration-150 hover:bg-brand-dark active:scale-[0.97]"
        >
          {t.browseMenu}
          <ArrowRightIcon width={18} height={18} />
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
  const portions = available.reduce((sum, line) => sum + line.qty, 0);

  return (
    <div className="grid gap-6 md:gap-8 lg:grid-cols-[1fr_minmax(0,28rem)] lg:items-start">
      <section aria-labelledby="cart-items" className="overflow-hidden rounded-lg bg-white shadow-card ring-1 ring-ink/5">
        <h2 id="cart-items" className="sr-only">
          {t.items}
        </h2>
        <ul className="divide-y divide-line">
          {cart.map((line) => {
            const entry = catalog[line.slug];
            const ok = Boolean(entry?.isAvailable);
            const name = pick(entry?.nameVi ?? line.nameVi, entry ? entry.nameEn : line.nameEn, lang);
            const price = entry?.price ?? line.price;
            return (
              // Điện thoại: [tên · giá | thành tiền] / [− n + | Bỏ]. Từ sm: một hàng tên | − n + | thành tiền | Bỏ.
              <li
                key={line.slug}
                data-cart-line={line.slug}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_auto_7.5rem_auto] sm:px-5"
              >
                <div className="min-w-0">
                  <p className={`font-display text-xl leading-snug ${ok ? "text-ink" : "text-ink-soft line-through"}`}>
                    {name}
                  </p>
                  {ok ? (
                    <p className="text-sm tabular-nums text-ink-soft">{formatPrice(price, lang)}</p>
                  ) : (
                    <p className="text-sm font-medium text-brand">{t.unavailable}</p>
                  )}
                </div>
                {ok && (
                  <>
                    <p
                      className="text-right text-lg font-semibold tabular-nums text-ink sm:order-3"
                      data-line-total
                    >
                      {formatPrice(price * line.qty, lang)}
                    </p>
                    <AddToCartButton
                      product={{ slug: line.slug, nameVi: entry!.nameVi, nameEn: entry!.nameEn, price }}
                      lang={lang}
                      className="justify-self-start sm:order-2"
                    />
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setQuantity({ slug: line.slug, nameVi: line.nameVi, nameEn: line.nameEn, price }, 0)}
                  aria-label={`${t.removeItem} ${name}`}
                  className="inline-flex min-h-11 items-center gap-1.5 justify-self-end rounded-sm px-2 text-sm text-ink-soft transition-colors hover:bg-brand/5 hover:text-brand sm:order-4"
                >
                  <TrashIcon width={18} height={18} />
                  {t.remove}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex items-baseline justify-between gap-4 border-t border-line bg-paper-deep/50 px-4 py-4 sm:px-5">
          <p className="text-lg font-medium text-ink">
            {t.subtotal}
            <span className="ml-2 text-sm font-normal text-ink-soft" data-cart-portions>
              {t.itemCount.replace("{n}", String(portions))}
            </span>
          </p>
          <p className="text-2xl font-semibold tabular-nums text-brand">{formatPrice(subtotal, lang)}</p>
        </div>
      </section>

      <section aria-labelledby="checkout" className="rounded-lg bg-white p-5 shadow-card ring-1 ring-ink/5 md:p-6 lg:sticky lg:top-24">
        <h2 id="checkout" className="mb-1 font-display text-2xl font-medium text-ink">
          {t.yourInfo}
        </h2>
        <p
          className={`mb-5 mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-medium ${
            isOpen ? "bg-[#e3ecdf] text-[#2f5a2a]" : "bg-brand/[0.07] text-brand"
          }`}
        >
          <span aria-hidden="true" className={`size-1.5 rounded-full ${isOpen ? "bg-[#3f7a38]" : "bg-brand"}`} />
          {statusText}
        </p>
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
