"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useId, useRef, type ReactNode } from "react";
import type { NavItem } from "@/lib/i18n";
import { BrandMark } from "./BrandMark";
import { ArrowRightIcon, CloseIcon, MenuIcon } from "./icons";

type Labels = { open: string; close: string; nav: string; siteName: string; tagline: string };

/**
 * Nút ☰ + ngăn điều hướng trượt từ phải (chỉ di động). `<dialog>` + `showModal()`: trình duyệt tự giữ focus bên trong,
 * Esc để đóng, phần sau không bấm được. Hiệu ứng trượt / hiện lần lượt nằm ở `.nav-drawer` trong globals.css.
 * `children`: khối liên hệ cuối ngăn (giờ mở cửa, Gọi / Zalo / Chỉ đường) do máy chủ render.
 */
export function MobileNav({ items, labels, children }: { items: NavItem[]; labels: Labels; children?: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelId = useId();
  const close = () => dialogRef.current?.close();

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-controls={panelId}
        aria-label={labels.open}
        onClick={() => dialogRef.current?.showModal()}
        className="flex h-11 w-11 items-center justify-center rounded-sm text-paper hover:bg-paper/10"
      >
        <MenuIcon width={24} height={24} />
      </button>

      <dialog
        ref={dialogRef}
        id={panelId}
        aria-label={labels.nav}
        onClick={(event) => {
          const target = event.target as Element;
          // Bấm nền tối quanh ngăn, hoặc chọn một link → đóng.
          if (target === event.currentTarget || target.closest("a[href]")) close();
        }}
        className="nav-drawer fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-[min(88vw,24rem)] max-w-none overflow-y-auto overscroll-contain border-l border-brass/40 p-0 text-paper"
      >
        <div className="flex min-h-full flex-col px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <div className="flex h-16 shrink-0 items-center justify-between">
            <BrandMark name={labels.siteName} size="sm" />
            <button
              type="button"
              onClick={close}
              aria-label={labels.close}
              className="-mr-1 flex size-11 items-center justify-center rounded-full bg-paper/5 text-paper ring-1 ring-paper/20 transition-colors hover:bg-paper/15"
            >
              <CloseIcon width={20} height={20} />
            </button>
          </div>
          <p className="mt-1 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-brass-light">
            <span aria-hidden="true" className="h-px w-7 bg-brass-light/70" />
            {labels.tagline}
          </p>

          <nav aria-label={labels.nav} className="mt-5">
            {/* Đường dẫn hiện tại chỉ biết lúc request ở các trang `[slug]` → Suspense, tạm thời chưa tô mục nào. */}
            <Suspense fallback={<NavList items={items} current={null} />}>
              <CurrentNavList items={items} />
            </Suspense>
          </nav>

          <div className="mt-auto pt-7">{children}</div>
        </div>
      </dialog>
    </div>
  );
}

function CurrentNavList({ items }: { items: NavItem[] }) {
  return <NavList items={items} current={usePathname()} />;
}

function NavList({ items, current }: { items: NavItem[]; current: string | null }) {
  const home = items[0]?.href;
  return (
    <ul className="border-t border-paper/10">
      {items.map((item, i) => {
        const here = current === item.href || (item.href !== home && Boolean(current?.startsWith(`${item.href}/`)));
        return (
          <li key={item.href} className="nav-drawer-item border-b border-paper/10" style={{ "--i": i } as React.CSSProperties}>
            <Link
              href={item.href}
              aria-current={here ? "page" : undefined}
              className={`relative flex min-h-15 items-center gap-4 py-2 transition-colors active:bg-paper/5 ${
                here ? "text-brass-light" : "text-paper"
              }`}
            >
              {here && <span aria-hidden="true" className="absolute inset-y-3 -left-5 w-1 rounded-r-full bg-brand" />}
              <span aria-hidden="true" className="w-5 text-xs font-semibold tabular-nums text-brass-light/70">
                0{i + 1}
              </span>
              <span className="flex-1 font-display text-[1.6rem] font-medium leading-tight">{item.label}</span>
              <ArrowRightIcon width={18} height={18} className={here ? "text-brass-light" : "text-paper/35"} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
