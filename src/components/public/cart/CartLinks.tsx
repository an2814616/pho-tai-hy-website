"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cartPath, formatPrice, ui, type Lang } from "@/lib/i18n";
import { BagIcon } from "../icons";
import { cartCount, cartSubtotal, useCart } from "./cart-store";

/**
 * Nút giỏ trên header – mọi cỡ màn hình (điện thoại: giữa VI/EN và nút ☰), để khách luôn vào được giỏ và
 * "Đơn gần đây" kể cả khi giỏ trống. Chỉ render khi đang nhận đơn (SiteHeader kiểm tra).
 */
export function HeaderCartLink({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const count = cartCount(useCart());

  return (
    <Link
      href={cartPath(lang)}
      aria-label={count > 0 ? `${t.cart}: ${count} ${t.cartItems}` : t.cart}
      className="relative inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-sm text-paper transition-colors hover:text-brass-light md:text-paper/80 md:hover:text-paper"
    >
      <BagIcon width={22} height={22} />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[0.7rem] font-semibold tabular-nums text-paper"
        >
          {count}
        </span>
      )}
    </Link>
  );
}

/** Ô "Giỏ hàng" ở thanh dưới di động (cạnh Gọi · Zalo · Chỉ đường): luôn thấy, có số món, tô đậm khi đang ở trang giỏ. */
export function MobileCartTab({ lang, className }: { lang: Lang; className: string }) {
  const t = ui[lang];
  const count = cartCount(useCart());
  const here = usePathname() === cartPath(lang);

  return (
    <Link
      href={cartPath(lang)}
      aria-label={count > 0 ? `${t.cart}: ${count} ${t.cartItems}` : t.cart}
      aria-current={here ? "page" : undefined}
      data-mobile-cart-tab
      className={`${className} ${here ? "bg-paper/10 text-brass-light" : ""}`}
    >
      <span className="relative">
        <BagIcon className="text-brass-light" />
        {count > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-2.5 -top-1.5 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-brand px-1 text-[0.65rem] font-semibold leading-none tabular-nums text-paper ring-2 ring-paper"
          >
            {count}
          </span>
        )}
      </span>
      {t.cart}
    </Link>
  );
}

/**
 * Dải "Xem giỏ (n món) · tạm tính" nằm ngay trên thanh Gọi · Zalo · Chỉ đường (chỉ di động),
 * chỉ hiện khi giỏ có món và không phải đang ở trang giỏ. Kèm một khối chừa chỗ trong luồng trang
 * để dải cố định không che chân trang.
 */
export function MobileCartBar({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const cart = useCart();
  const pathname = usePathname();
  const count = cartCount(cart);

  if (count === 0 || pathname === cartPath(lang)) return null;

  return (
    <>
      <div aria-hidden="true" className="h-14 md:hidden" />
      <Link
        href={cartPath(lang)}
        className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-40 flex min-h-14 items-center justify-between gap-3 bg-brand px-4 text-paper shadow-[0_-2px_8px_rgba(0,0,0,0.12)] active:bg-brand-dark md:hidden"
      >
        <span className="flex items-center gap-2 font-medium">
          <BagIcon />
          {t.viewCart} ({count} {t.cartItems})
        </span>
        <span className="font-semibold tabular-nums">
          <span className="sr-only">{t.subtotal}: </span>
          {formatPrice(cartSubtotal(cart), lang)}
          <span aria-hidden="true"> →</span>
        </span>
      </Link>
    </>
  );
}
