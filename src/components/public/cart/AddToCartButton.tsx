"use client";

import { formatPrice, pick, ui, type Lang } from "@/lib/i18n";
import { MAX_QTY, setQuantity, useCart, type CartProduct } from "./cart-store";

/**
 * Nút "+ Thêm" → sau khi thêm đổi thành bộ − n +. `relative z-10` để nằm trên link phủ cả thẻ món
 * (`after:absolute after:inset-0`). Vùng chạm 44×44px. Chỉ render khi đang nhận đơn và món còn.
 */
export function AddToCartButton({
  product,
  lang,
  size = "sm",
  className = "",
}: {
  product: CartProduct;
  lang: Lang;
  /**
   * `icon`: nút "+" tròn 44px (hàng món trong thực đơn); đã có trong giỏ thì hiện bộ − n + như `sm`.
   * `full`: nút đỏ đặc rộng hết khung, cao 48px, kèm giá (trang chi tiết món); đã có → bộ − n + rộng hết khung.
   */
  size?: "sm" | "lg" | "icon" | "full";
  className?: string;
}) {
  const t = ui[lang];
  const cart = useCart();
  const qty = cart.find((line) => line.slug === product.slug)?.qty ?? 0;
  const name = pick(product.nameVi, product.nameEn, lang);
  const text = size === "lg" || size === "full" ? "text-base" : "text-sm";

  if (qty === 0 && size === "full") {
    return (
      <button
        type="button"
        onClick={() => setQuantity(product, 1)}
        aria-label={`${t.addToCartFor} ${name}`}
        className={`relative z-10 flex min-h-12 w-full items-center justify-center gap-2 rounded-sm bg-brand px-6 font-medium text-paper shadow-card transition-[background-color,scale] duration-150 hover:bg-brand-dark active:scale-[0.98] ${className}`}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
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
        className={`relative z-10 inline-flex size-11 items-center justify-center rounded-full border border-brand bg-paper text-brand shadow-card transition-[color,background-color,scale] duration-150 hover:bg-brand hover:text-paper active:scale-90 ${className}`}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
    );
  }

  if (qty === 0) {
    return (
      <button
        type="button"
        onClick={() => setQuantity(product, 1)}
        aria-label={`${t.addToCartFor} ${name}`}
        className={`relative z-10 inline-flex min-h-11 items-center gap-1.5 rounded-sm border border-brand px-4 font-medium text-brand transition-colors hover:bg-brand hover:text-paper ${text} ${className}`}
      >
        <span aria-hidden="true" className="text-lg leading-none">+</span>
        {t.addToCart}
      </button>
    );
  }

  const full = size === "full";
  const stepper = `flex ${full ? "min-h-12 min-w-14 text-xl" : "min-h-11 min-w-11 text-lg"} items-center justify-center leading-none text-brand transition-colors hover:bg-brand hover:text-paper disabled:text-ink-soft/50 disabled:hover:bg-transparent`;

  return (
    <div
      role="group"
      aria-label={name}
      className={`relative z-10 items-center rounded-sm border-brand bg-paper ${full ? "flex w-full justify-between border-2" : "inline-flex border"} ${text} ${className}`}
    >
      <button
        type="button"
        onClick={() => setQuantity(product, qty - 1)}
        aria-label={`${t.decreaseQty}: ${name}`}
        className={stepper}
      >
        <span aria-hidden="true">−</span>
      </button>
      <span aria-live="polite" className={`min-w-8 text-center font-semibold tabular-nums text-ink ${full ? "text-lg" : ""}`}>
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
