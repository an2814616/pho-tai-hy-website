"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ComponentType, type SVGProps } from "react";
import {
  IconBowl,
  IconChevronDown,
  IconClock,
  IconExternal,
  IconHistory,
  IconHome,
  IconImage,
  IconLayout,
  IconMore,
  IconNews,
  IconReceipt,
  IconSettings,
  IconSidebar,
  IconStore,
  IconUser,
  IconUsers,
} from "./icons";
import { useLiveNewOrderCount } from "./orders/NewOrderBell";
import { SignOutButton } from "./SignOutButton";

export type AdminNavIcon =
  | "home"
  | "orders"
  | "menu"
  | "content"
  | "media"
  | "settings"
  | "users"
  | "audit"
  | "homepage"
  | "store"
  | "hours";
export type AdminNavLink = { href: string; label: string; icon: AdminNavIcon };
export type AdminNavGroup = { id: string; label: string | null; items: AdminNavLink[] };

const ICONS: Record<AdminNavIcon | "account", ComponentType<SVGProps<SVGSVGElement>>> = {
  home: IconHome,
  orders: IconReceipt,
  menu: IconBowl,
  content: IconNews,
  media: IconImage,
  settings: IconSettings,
  users: IconUsers,
  audit: IconHistory,
  homepage: IconLayout,
  store: IconStore,
  hours: IconClock,
  account: IconUser,
};

/** Cookie nhớ thanh bên đang thu nhỏ (đọc ở layout server → không nháy khi tải trang). */
export const NAV_COLLAPSED_COOKIE = "cms_nav";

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
 * Điều hướng CMS (bước 48).
 * - Máy tính: thanh bên trái, mục gom theo nhóm (Nội dung website · Quán · Hệ thống), mỗi nhóm bấm tiêu đề để
 *   thu gọn / mở; nút cuối thanh thu cả thanh lại chỉ còn icon (nhớ bằng cookie).
 * - Điện thoại: thanh dưới cố định – 3 mục chính (`primary`) · Thêm (các nhóm còn lại + tài khoản + đăng xuất).
 * Số đơn Mới cập nhật trực tiếp theo chuông (`useLiveNewOrderCount`).
 */
export function AdminNav({
  groups,
  primary,
  newOrders,
  collapsed: initialCollapsed,
  user,
}: {
  groups: AdminNavGroup[];
  /** href của 3 mục nằm thẳng trên thanh dưới điện thoại */
  primary: string[];
  newOrders: number;
  collapsed: boolean;
  user: { name: string; role: string };
}) {
  const pathname = usePathname();
  const count = useLiveNewOrderCount(newOrders);
  const [collapsed, setCollapsed] = useState(initialCollapsed);

  function toggle() {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${NAV_COLLAPSED_COOKIE}=${next ? "1" : "0"}; path=/admin; max-age=31536000; samesite=lax`;
  }

  return (
    <>
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-stone-200 bg-white transition-[width] duration-200 md:flex ${
          collapsed ? "w-[4.5rem]" : "w-64"
        }`}
        data-collapsed={collapsed ? "" : undefined}
      >
        <Link
          href="/admin"
          className={`flex min-h-16 items-center gap-2.5 border-b border-stone-100 ${collapsed ? "justify-center px-2" : "px-5"}`}
          aria-label="Phở Tài Hy – Tổng quan quản trị"
        >
          <span className="font-display text-xl font-semibold text-red-700">{collapsed ? "TH" : "Phở Tài Hy"}</span>
          {!collapsed && <span className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-stone-500">Quản trị</span>}
        </Link>

        <nav aria-label="Menu quản trị" className="flex-1 overflow-y-auto px-2 py-3">
          {groups.map((group) => (
            <SideGroup key={group.id} group={group} collapsed={collapsed} pathname={pathname} count={count} />
          ))}
        </nav>

        <div className="space-y-1 border-t border-stone-100 p-2">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            title="Xem website"
            className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900 ${collapsed ? "justify-center px-0" : ""}`}
          >
            <IconExternal className="shrink-0 text-stone-500" />
            {!collapsed && "Xem website"}
          </a>
          <Link
            href="/admin/account"
            title={`${user.name} · ${user.role}`}
            aria-current={pathname.startsWith("/admin/account") ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-stone-600 hover:bg-stone-100 hover:text-stone-900 aria-[current=page]:bg-red-50 aria-[current=page]:text-red-800 ${collapsed ? "justify-center px-0" : ""}`}
          >
            <IconUser className="shrink-0 text-stone-500" />
            {!collapsed && (
              <span className="min-w-0 truncate">
                <span className="font-medium text-stone-800">{user.name}</span> · {user.role}
              </span>
            )}
          </Link>
          {!collapsed && <SignOutButton variant="menu" />}
          <button
            type="button"
            onClick={toggle}
            aria-pressed={collapsed}
            title={collapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"}
            className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-stone-500 hover:bg-stone-100 hover:text-stone-900 ${collapsed ? "justify-center px-0" : ""}`}
          >
            <IconSidebar className="shrink-0" />
            {!collapsed && "Thu gọn thanh bên"}
            <span className="sr-only">{collapsed ? "Mở rộng thanh bên" : ""}</span>
          </button>
        </div>
      </aside>

      <MobileBar groups={groups} primary={primary} pathname={pathname} count={count} />
    </>
  );
}

function SideLink({ item, collapsed, active, count }: { item: AdminNavLink; collapsed: boolean; active: boolean; count: number }) {
  const Icon = ICONS[item.icon];
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={collapsed ? item.label : undefined}
      className={`relative flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
        active ? "bg-red-50 text-red-800" : "text-stone-700 hover:bg-stone-100 hover:text-stone-900"
      } ${collapsed ? "justify-center px-0" : ""}`}
    >
      <Icon className={`shrink-0 ${active ? "text-red-700" : "text-stone-500"}`} />
      {collapsed ? (
        <span className="sr-only">{item.label}</span>
      ) : (
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
      )}
      {item.icon === "orders" && <Badge count={count} className={collapsed ? "absolute right-1 top-1" : ""} />}
    </Link>
  );
}

function SideGroup({ group, collapsed, pathname, count }: { group: AdminNavGroup; collapsed: boolean; pathname: string; count: number }) {
  const list = (
    <ul className="space-y-0.5">
      {group.items.map((item) => (
        <li key={item.href}>
          <SideLink item={item} collapsed={collapsed} active={isActive(pathname, item.href)} count={count} />
        </li>
      ))}
    </ul>
  );
  if (!group.label) return <div className="mb-3">{list}</div>;
  if (collapsed) {
    return (
      <div className="mb-3 border-t border-stone-100 pt-3" role="group" aria-label={group.label}>
        {list}
      </div>
    );
  }
  return (
    // Nhóm "Khác": đóng sẵn cho gọn, tự mở khi đang ở một trang trong nhóm.
    <details open={group.items.some((item) => isActive(pathname, item.href))} className="group/nav mb-2 mt-3 border-t border-stone-100 pt-2">
      <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between rounded-md px-3 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-stone-500 hover:text-stone-800 [&::-webkit-details-marker]:hidden">
        {group.label}
        <IconChevronDown width={16} height={16} className="transition-transform group-open/nav:rotate-180" />
      </summary>
      <div className="pt-0.5">{list}</div>
    </details>
  );
}

function MobileBar({ groups, primary, pathname, count }: { groups: AdminNavGroup[]; primary: string[]; pathname: string; count: number }) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const all = groups.flatMap((group) => group.items);
  const primaryItems = primary.map((href) => all.find((item) => item.href === href)).filter((item): item is AdminNavLink => Boolean(item));
  const moreGroups = groups
    .map((group) => ({ ...group, items: group.items.filter((item) => !primary.includes(item.href)) }))
    .filter((group) => group.items.length > 0);
  const moreActive =
    moreGroups.some((group) => group.items.some((item) => isActive(pathname, item.href))) || pathname.startsWith("/admin/account");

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
    `relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[0.7rem] font-medium ${active ? "text-red-800" : "text-stone-600"}`;
  const sheetLink = (active: boolean) =>
    `flex min-h-12 items-center gap-2.5 rounded-xl px-3 text-sm font-medium ${active ? "bg-red-50 text-red-800" : "text-stone-800 hover:bg-stone-100"}`;

  return (
    <div className="md:hidden">
      {open && (
        <div
          ref={panel}
          id="admin-more-menu"
          className="fixed inset-x-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-40 max-h-[70svh] overflow-y-auto rounded-2xl border border-stone-200 bg-white p-2 shadow-lg"
        >
          {moreGroups.map((group) => (
            <div key={group.id} className="mb-1">
              {group.label && <p className="px-3 pb-1 pt-2 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-stone-500">{group.label}</p>}
              <ul className="grid grid-cols-2 gap-1">
                {group.items.map((item) => {
                  const Icon = ICONS[item.icon];
                  const active = isActive(pathname, item.href);
                  return (
                    <li key={item.href}>
                      <Link href={item.href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined} className={sheetLink(active)}>
                        <Icon className={active ? "text-red-700" : "text-stone-500"} />
                        {item.label}
                        {item.icon === "orders" && <Badge count={count} />}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          <div className="mt-1 border-t border-stone-100 pt-1">
            <ul className="grid grid-cols-2 gap-1">
              <li>
                <Link
                  href="/admin/account"
                  onClick={() => setOpen(false)}
                  aria-current={pathname.startsWith("/admin/account") ? "page" : undefined}
                  className={sheetLink(pathname.startsWith("/admin/account"))}
                >
                  <IconUser className="text-stone-500" />
                  Tài khoản
                </Link>
              </li>
              <li>
                <a href="/" target="_blank" rel="noreferrer" className={sheetLink(false)}>
                  <IconExternal className="text-stone-500" />
                  Xem website
                </a>
              </li>
              <li className="col-span-2">
                <SignOutButton variant="menu" />
              </li>
            </ul>
          </div>
        </div>
      )}

      <nav
        aria-label="Menu quản trị"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
      >
        <ul className="flex">
          {primaryItems.map((item) => {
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
