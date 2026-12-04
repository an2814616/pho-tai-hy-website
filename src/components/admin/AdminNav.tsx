"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ComponentType, type SVGProps } from "react";
import {
  IconBowl,
  IconHistory,
  IconHome,
  IconImage,
  IconMore,
  IconNews,
  IconReceipt,
  IconSettings,
  IconUser,
  IconUsers,
} from "./icons";
import { useLiveNewOrderCount } from "./orders/NewOrderBell";
import { SignOutButton } from "./SignOutButton";

export type AdminNavIcon = "home" | "orders" | "menu" | "content" | "media" | "settings" | "users" | "audit";
export type AdminNavLink = { href: string; label: string; icon: AdminNavIcon };

const ICONS: Record<AdminNavIcon | "account", ComponentType<SVGProps<SVGSVGElement>>> = {
  home: IconHome,
  orders: IconReceipt,
  menu: IconBowl,
  content: IconNews,
  media: IconImage,
  settings: IconSettings,
  users: IconUsers,
  audit: IconHistory,
  account: IconUser,
};

/** Trên điện thoại, 3 mục này nằm thẳng trên thanh dưới; còn lại vào "Thêm". */
const PRIMARY_MOBILE = ["/admin/orders", "/admin/menu", "/admin/content"];

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

function Badge({ count, className = "" }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      className={`inline-flex min-w-5 items-center justify-center rounded-full bg-red-700 px-1.5 text-xs font-bold leading-5 text-white ${className}`}
      data-new-orders={count}
    >
      {count}
      <span className="sr-only"> đơn mới</span>
    </span>
  );
}

/**
 * Menu CMS (bước 17b). Máy tính: hàng tab có icon dưới header, tô trang đang mở.
 * Điện thoại: thanh dưới cố định – Đơn hàng · Thực đơn · Bài viết · Thêm (các trang còn lại + tài khoản + đăng xuất).
 * Số đơn Mới cập nhật trực tiếp theo chuông (`useLiveNewOrderCount`).
 */
export function AdminNav({ items, newOrders }: { items: AdminNavLink[]; newOrders: number }) {
  const pathname = usePathname();
  const count = useLiveNewOrderCount(newOrders);
  const primary = items.filter((item) => PRIMARY_MOBILE.includes(item.href));
  const more = items.filter((item) => !PRIMARY_MOBILE.includes(item.href));
  const moreActive = more.some((item) => isActive(pathname, item.href)) || pathname.startsWith("/admin/account");

  return (
    <>
      <nav aria-label="Menu quản trị" className="mx-auto hidden max-w-6xl px-2 md:block">
        <ul className="flex gap-1">
          {items.map((item) => {
            const Icon = ICONS[item.icon];
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex min-h-11 items-center gap-2 rounded-t-lg px-3 text-sm font-medium transition-colors ${
                    active
                      ? "text-red-800 after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-red-700"
                      : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                  }`}
                >
                  <Icon className={active ? "text-red-700" : "text-stone-500"} />
                  {item.label}
                  {item.icon === "orders" && <Badge count={count} />}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <MobileBar primary={primary} more={more} moreActive={moreActive} pathname={pathname} count={count} />
    </>
  );
}

function MobileBar({
  primary,
  more,
  moreActive,
  pathname,
  count,
}: {
  primary: AdminNavLink[];
  more: AdminNavLink[];
  moreActive: boolean;
  pathname: string;
  count: number;
}) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  // Đóng khi bấm ra ngoài / phím Esc. (Chuyển trang: đóng ngay trong onClick của từng link.)
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !button.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  const tabClass = (active: boolean) =>
    `relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[0.7rem] font-medium ${
      active ? "text-red-800" : "text-stone-600"
    }`;

  return (
    <div className="md:hidden">
      {open && (
        <div
          ref={panel}
          id="admin-more-menu"
          className="fixed inset-x-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-40 rounded-2xl border border-stone-200 bg-white p-2 shadow-lg"
        >
          <ul className="grid grid-cols-2 gap-1">
            {more.map((item) => {
              const Icon = ICONS[item.icon];
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-12 items-center gap-2.5 rounded-xl px-3 text-sm font-medium ${
                      active ? "bg-red-50 text-red-800" : "text-stone-800 hover:bg-stone-100"
                    }`}
                  >
                    <Icon className={active ? "text-red-700" : "text-stone-500"} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
            <li>
              <Link
                href="/admin/account"
                onClick={() => setOpen(false)}
                aria-current={pathname.startsWith("/admin/account") ? "page" : undefined}
                className={`flex min-h-12 items-center gap-2.5 rounded-xl px-3 text-sm font-medium ${
                  pathname.startsWith("/admin/account") ? "bg-red-50 text-red-800" : "text-stone-800 hover:bg-stone-100"
                }`}
              >
                <IconUser className="text-stone-500" />
                Tài khoản
              </Link>
            </li>
            <li>
              <SignOutButton variant="menu" />
            </li>
          </ul>
        </div>
      )}

      <nav
        aria-label="Menu quản trị"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
      >
        <ul className="flex">
          {primary.map((item) => {
            const Icon = ICONS[item.icon];
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href} className="flex flex-1">
                <Link href={item.href} aria-current={active ? "page" : undefined} className={tabClass(active)}>
                  {active && <span aria-hidden="true" className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-red-700" />}
                  <span className="relative">
                    <Icon className={active ? "text-red-700" : "text-stone-500"} width={22} height={22} />
                    {item.icon === "orders" && <Badge count={count} className="absolute -right-3.5 -top-1.5" />}
                  </span>
                  {item.label}
                </Link>
              </li>
            );
          })}
          <li className="flex flex-1">
            <button
              ref={button}
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="admin-more-menu"
              className={tabClass(moreActive || open)}
            >
              {moreActive && <span aria-hidden="true" className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-red-700" />}
              <IconMore className={moreActive || open ? "text-red-700" : "text-stone-500"} width={22} height={22} />
              Thêm
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
