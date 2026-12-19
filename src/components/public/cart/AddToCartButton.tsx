"use client";

import Link from "next/link";
import { useState } from "react";
import { cartPath, formatPrice, pick, ui, type Lang } from "@/lib/i18n";
import { hasOptions, type PublicOptionGroup } from "@/lib/menu-options";
import { cartLineKey, MAX_QTY, setQuantity, slugCount, useCart, type CartProduct } from "./cart-store";
import { OptionSheet } from "./OptionSheet";

const plusIcon = (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
);

/**
 * Nút "+ Thêm" → sau khi thêm đổi thành bộ − n +. `relative z-10` để nằm trên link phủ cả thẻ món
 * (`after:absolute after:inset-0`). Vùng chạm 44×44px. Chỉ render khi đang nhận đơn và món còn.
 *
 * Món có nhóm tuỳ chọn (`optionGroups`, ADR 0004): nút luôn mở bảng chọn topping / sở thích (`OptionSheet`);
 * mỗi bộ tuỳ chọn là một dòng giỏ riêng nên không có bộ − n + ở đây – chỉ hiện số phần đã có trong giỏ.
 */
export function AddToCartButton({
  product,
  lang,
  size = "sm",
  className = "",
  optionGroups,
}: {
  product: CartProduct;
  lang: Lang;
  /**
   * `icon`: nút "+" tròn 44px (hàng món trong thực đơn); đã có trong giỏ thì hiện bộ − n + như `sm`.
   * `full`: nút đỏ đặc rộng hết khung, cao 48px, kèm giá (trang chi tiết món); đã có → bộ − n + rộng hết khung.
   */
  size?: "sm" | "lg" | "icon" | "full";
  className?: string;
  /** Nhóm tuỳ chọn của món (danh mục) – có lựa chọn thì bấm "+" mở bảng chọn */
  optionGroups?: PublicOptionGroup[];
}) {
  const t = ui[lang];
  const cart = useCart();
  const [sheetOpen, setSheetOpen] = useState(false);
  const name = pick(product.nameVi, product.nameEn, lang);
  const text = size === "lg" || size === "full" ? "text-base" : "text-sm";

  if (hasOptions(optionGroups)) {
    const inCart = slugCount(cart, product.slug);
    const open = () => setSheetOpen(true);
    const sheet = sheetOpen && (
      <OptionSheet
        product={{ slug: product.slug, nameVi: product.nameVi, nameEn: product.nameEn, price: product.price }}
        groups={optionGroups!}
        lang={lang}
        onClose={() => setSheetOpen(false)}
      />
    );
    if (size === "full") {
      return (
        <div className={`space-y-2 ${className}`}>
          <button
            type="button"
            onClick={open}
            aria-haspopup="dialog"
            aria-label={`${t.addToCartFor} ${name}`}
            className="relative z-10 flex min-h-12 w-full items-center justify-center gap-2 rounded-sm bg-brand px-6 font-medium text-paper shadow-card transition-[background-color,scale] duration-150 hover:bg-brand-dark active:scale-[0.98]"
          >
            {plusIcon}
            {t.addToCartLong}
            <span aria-hidden="true" className="text-paper/60">·</span>
            <span className="tabular-nums">{formatPrice(product.price, lang)}</span>
          </button>
          {inCart > 0 && (
            <p className="text-center text-sm text-paper/75">
              {t.inCartCount.replace("{n}", String(inCart))} ·{" "}
              <Link href={cartPath(lang)} className="font-medium text-brass-light underline underline-offset-4">
                {t.viewCart}
              </Link>
            </p>
          )}
          {sheet}
        </div>
      );
    }
    return (
      <>
        <button
          type="button"
          onClick={open}
          aria-haspopup="dialog"
          aria-label={inCart > 0 ? `${t.addToCartFor} ${name} (${t.inCartCount.replace("{n}", String(inCart))})` : `${t.addToCartFor} ${name}`}
          title={t.addToCart}
          className={`relative z-10 inline-flex size-11 items-center justify-center rounded-full border border-brass-light bg-table text-brass-light shadow-card transition-[color,background-color,scale] duration-150 hover:bg-brand hover:text-paper active:scale-90 ${className}`}
        >
          {plusIcon}
          {inCart > 0 && (
            <span
              aria-hidden="true"
              className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[0.7rem] font-semibold tabular-nums text-paper ring-2 ring-paper"
            >
              {inCart}
            </span>
          )}
        </button>
        {sheet}
      </>
    );
  }

  const key = cartLineKey(product);
  const qty = cart.find((line) => cartLineKey(line) === key)?.qty ?? 0;

  if (qty === 0 && size === "full") {
    return (
      <button
        type="button"
        onClick={() => setQuantity(product, 1)}
        aria-label={`${t.addToCartFor} ${name}`}
        className={`relative z-10 flex min-h-12 w-full items-center justify-center gap-2 rounded-sm bg-brand px-6 font-medium text-paper shadow-card transition-[background-color,scale] duration-150 hover:bg-brand-dark active:scale-[0.98] ${className}`}
      >
        {plusIcon}
        {t.addToCartLong}
        <span aria-hidden="true" className="text-paper/60">·</span>
        <span className="tabular-nums">{formatPrice(product.price, lang)}</span>
      </button>
    );
  }

  if (qty === 0 && size === "icon") {
    return (
      <button
        type="button"
        onClick={() => setQuantity(product, 1)}
        aria-label={`${t.addToCartFor} ${name}`}
        title={t.addToCart}
        className={`relative z-10 inline-flex size-11 items-center justify-center rounded-full border border-brass-light bg-table text-brass-light shadow-card transition-[color,background-color,scale] duration-150 hover:bg-brand hover:text-paper active:scale-90 ${className}`}
      >
        {plusIcon}
      </button>
    );
  }

  if (qty === 0) {
    return (
      <button
        type="button"
        onClick={() => setQuantity(product, 1)}
        aria-label={`${t.addToCartFor} ${name}`}
        className={`relative z-10 inline-flex min-h-11 items-center gap-1.5 rounded-sm border border-brass-light px-4 font-medium text-brass-light transition-colors hover:bg-brand hover:text-paper ${text} ${className}`}
      >
        <span aria-hidden="true" className="text-lg leading-none">+</span>
        {t.addToCart}
      </button>
    );
  }

  const full = size === "full";
  const stepper = `flex ${full ? "min-h-12 min-w-14 text-xl" : "min-h-11 min-w-11 text-lg"} items-center justify-center leading-none text-brass-light transition-colors hover:bg-brand hover:text-paper disabled:text-ink-soft/50 disabled:hover:bg-transparent`;

  return (
    <div
      role="group"
      aria-label={name}
      className={`relative z-10 items-center rounded-sm border-brass-light bg-table ${full ? "flex w-full justify-between border-2" : "inline-flex border"} ${text} ${className}`}
    >
      <button
        type="button"
        onClick={() => setQuantity(product, qty - 1)}
        aria-label={`${t.decreaseQty}: ${name}`}
        className={stepper}
      >
        <span aria-hidden="true">−</span>
      </button>
      <span aria-live="polite" className={`min-w-8 text-center font-semibold tabular-nums text-paper ${full ? "text-lg" : ""}`}>
        {qty}
        <span className="sr-only"> {t.inCart}</span>
      </span>
      <button
        type="button"
        onClick={() => setQuantity(product, qty + 1)}
        disabled={qty >= MAX_QTY}
        aria-label={`${t.increaseQty}: ${name}`}
        className={stepper}
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  );
}
