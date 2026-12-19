"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { formatPrice, pick, ui, type Lang } from "@/lib/i18n";
import { orderUi } from "@/lib/order-i18n";
import { optionsPrice, resolveOptions, type PublicOption, type PublicOptionGroup } from "@/lib/menu-options";
import type { DeliveryPricing } from "@/lib/order-pricing";
import { ArrowRightIcon, BowlMotif, TrashIcon } from "../icons";
import { AddToCartButton } from "./AddToCartButton";
import { cartLineKey, setQuantity, useCart, type CartLine } from "./cart-store";
import { CheckoutForm, type CheckoutLine } from "./CheckoutForm";

export type CatalogEntry = {
  nameVi: string;
  nameEn: string | null;
  price: number;
  isAvailable: boolean;
  /** Nhóm tuỳ chọn của món (theo danh mục) – ADR 0004 */
  optionGroups: PublicOptionGroup[];
};

type LineCheck = { ok: true; entry: CatalogEntry; options: PublicOption[]; unitPrice: number } | { ok: false };

/** Đối chiếu một dòng giỏ với thực đơn hiện tại: món còn bán + mọi tuỳ chọn còn hợp lệ → đơn giá mới. */
function checkLine(line: CartLine, catalog: Record<string, CatalogEntry>): LineCheck {
  const entry = catalog[line.slug];
  if (!entry?.isAvailable) return { ok: false };
  const options = resolveOptions(entry.optionGroups, line.options ?? []);
  if (!options) return { ok: false };
  return { ok: true, entry, options, unitPrice: entry.price + optionsPrice(options) };
}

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

  // Đồng bộ tên/đơn giá (gồm tuỳ chọn) trong giỏ (dùng cho dải "Xem giỏ" và header) theo thực đơn hiện tại.
  useEffect(() => {
    for (const line of cart) {
      const check = checkLine(line, catalog);
      if (
        check.ok &&
        (check.unitPrice !== line.price || check.entry.nameVi !== line.nameVi || check.entry.nameEn !== line.nameEn)
      ) {
        setQuantity(
          { slug: line.slug, nameVi: check.entry.nameVi, nameEn: check.entry.nameEn, price: check.unitPrice, options: line.options },
          line.qty,
        );
      }
    }
  }, [cart, catalog]);

  if (!hydrated) {
    return (
      <p role="status" className="py-12 text-center text-paper/75">
        {ui[lang].loading}
      </p>
    );
  }

  if (cart.length === 0) {
    return (
      <div
        className="mx-auto flex max-w-md flex-col items-center rounded-lg bg-card px-6 py-10 text-center shadow-card ring-1 ring-paper/10"
        data-cart-empty
      >
        <BowlMotif className="steam-rise w-24 text-brass-light/70" />
        <p className="mt-4 font-display text-2xl font-medium text-paper">{t.cartEmpty}</p>
        <p className="mt-2 text-paper/75">{t.cartEmptyHint}</p>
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
    const check = checkLine(line, catalog);
    if (check.ok) {
      available.push({ slug: line.slug, qty: line.qty, price: check.unitPrice, options: check.options.map((o) => o.id) });
    }
  }
  const subtotal = available.reduce((sum, line) => sum + line.price * line.qty, 0);
  const portions = available.reduce((sum, line) => sum + line.qty, 0);

  return (
    <div className="grid gap-6 md:gap-8 lg:grid-cols-[1fr_minmax(0,28rem)] lg:items-start">
      <section aria-labelledby="cart-items" className="overflow-hidden rounded-lg bg-card shadow-card ring-1 ring-paper/10">
        <h2 id="cart-items" className="sr-only">
          {t.items}
        </h2>
        <ul className="divide-y divide-paper/10">
          {cart.map((line) => {
            const entry = catalog[line.slug];
            const check = checkLine(line, catalog);
            const ok = check.ok;
            const name = pick(entry?.nameVi ?? line.nameVi, entry ? entry.nameEn : line.nameEn, lang);
            const price = check.ok ? check.unitPrice : line.price;
            const optionNames = check.ok ? check.options.map((o) => pick(o.nameVi, o.nameEn, lang)) : [];
            // Món còn nhưng tuỳ chọn không còn hợp lệ (quán đổi topping) → khác thông báo "hết món".
            const optionsChanged = !ok && Boolean(entry?.isAvailable);
            return (
              // Điện thoại: [tên · giá | thành tiền] / [− n + | Bỏ]. Từ sm: một hàng tên | − n + | thành tiền | Bỏ.
              <li
                key={cartLineKey(line)}
                data-cart-line={line.slug}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_auto_7.5rem_auto] sm:px-5"
              >
                <div className="min-w-0">
                  <p className={`font-display text-xl leading-snug ${ok ? "text-paper" : "text-paper/75 line-through"}`}>
                    {name}
                  </p>
                  {optionNames.length > 0 && (
                    <p className="text-sm leading-snug text-paper/75" data-line-options>
                      + {optionNames.join(", ")}
                    </p>
                  )}
                  {ok ? (
                    <p className="text-sm tabular-nums text-paper/75">{formatPrice(price, lang)}</p>
                  ) : (
                    <p className="text-sm font-medium text-brass-light">{optionsChanged ? t.optionsChanged : t.unavailable}</p>
                  )}
                </div>
                {ok && (
                  <>
                    <p
                      className="text-right text-lg font-semibold tabular-nums text-paper sm:order-3"
                      data-line-total
                    >
                      {formatPrice(price * line.qty, lang)}
                    </p>
                    <AddToCartButton
                      product={{ slug: line.slug, nameVi: entry!.nameVi, nameEn: entry!.nameEn, price, options: line.options }}
                      lang={lang}
                      className="justify-self-start sm:order-2"
                    />
                  </>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setQuantity({ slug: line.slug, nameVi: line.nameVi, nameEn: line.nameEn, price, options: line.options }, 0)
                  }
                  aria-label={`${t.removeItem} ${name}`}
                  className="inline-flex min-h-11 items-center gap-1.5 justify-self-end rounded-sm px-2 text-sm text-paper/75 transition-colors hover:bg-brass-light/10 hover:text-brass-light sm:order-4"
                >
                  <TrashIcon width={18} height={18} />
                  {t.remove}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex items-baseline justify-between gap-4 border-t border-paper/15 bg-paper/[0.06] px-4 py-4 sm:px-5">
          <p className="text-lg font-medium text-paper">
            {t.subtotal}
            <span className="ml-2 text-sm font-normal text-paper/75" data-cart-portions>
              {t.itemCount.replace("{n}", String(portions))}
            </span>
          </p>
          <p className="text-2xl font-semibold tabular-nums text-brass-light">{formatPrice(subtotal, lang)}</p>
        </div>
      </section>

      <section aria-labelledby="checkout" className="rounded-lg bg-card p-5 shadow-card ring-1 ring-paper/10 md:p-6 lg:sticky lg:top-24">
        <h2 id="checkout" className="mb-1 font-display text-2xl font-medium text-paper">
          {t.yourInfo}
        </h2>
        <p
          className={`mb-5 mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-medium ${
            isOpen ? "bg-[#b9d8b0]/15 text-[#b9d8b0]" : "bg-brass-light/10 text-brass-light"
          }`}
        >
          <span aria-hidden="true" className={`size-1.5 rounded-full ${isOpen ? "bg-[#9fd49a]" : "bg-brand"}`} />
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
          <p className="text-paper/75">{t.shopClosed}</p>
        )}
      </section>
    </div>
  );
}
