import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AdminNav, type AdminNavLink } from "@/components/admin/AdminNav";
import { IconUser } from "@/components/admin/icons";
import { BellToggle, NewOrderAlerts } from "@/components/admin/orders/NewOrderBell";
import { SignOutButton } from "@/components/admin/SignOutButton";
import { requireUser, type Role } from "@/server/auth/session";
import { newOrdersSnapshot } from "@/server/dal/admin-orders";
import { pollNewOrders } from "./orders/actions";

const NAV_ITEMS: (AdminNavLink & { roles: Role[] })[] = [
  { href: "/admin", label: "Tổng quan", icon: "home", roles: ["ADMIN", "EDITOR"] },
  { href: "/admin/orders", label: "Đơn hàng", icon: "orders", roles: ["ADMIN", "EDITOR"] },
  { href: "/admin/menu", label: "Thực đơn", icon: "menu", roles: ["ADMIN", "EDITOR"] },
  { href: "/admin/content", label: "Bài viết", icon: "content", roles: ["ADMIN", "EDITOR"] },
  { href: "/admin/media", label: "Thư viện ảnh", icon: "media", roles: ["ADMIN", "EDITOR"] },
  { href: "/admin/settings", label: "Cấu hình", icon: "settings", roles: ["ADMIN"] },
  { href: "/admin/users", label: "Người dùng", icon: "users", roles: ["ADMIN"] },
  { href: "/admin/audit", label: "Nhật ký", icon: "audit", roles: ["ADMIN"] },
];

/**
 * CMS luôn kiểm tra phiên đăng nhập lúc request nên không thể "chuyển trang tức thì";
 * cho phép chặn chờ (Next 16 instant navigation). Trang con vẫn có loading.tsx.
 */
export const instant = false;

const ROLE_LABEL: Record<Role, string> = { ADMIN: "Chủ quán", EDITOR: "Biên tập" };

/** Khung CMS: phiên đăng nhập đọc lúc request nên nằm trong Suspense (Cache Components). */
export default function WorkspaceLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<p className="p-8 text-center text-stone-500">Đang tải…</p>}>
      <AdminFrame>{children}</AdminFrame>
    </Suspense>
  );
}

async function AdminFrame({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const snapshot = await newOrdersSnapshot();
  const navItems = NAV_ITEMS.filter((item) => item.roles.includes(user.role)).map(({ href, label, icon }) => ({
    href,
    label,
    icon,
  }));

  return (
    <div className="min-h-screen">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
          <Link href="/admin" className="flex min-h-11 items-baseline gap-2.5" aria-label="Phở Tài Hy – Tổng quan quản trị">
            <span className="font-display text-xl font-semibold text-red-700">Phở Tài Hy</span>
            <span className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-stone-500">Quản trị</span>
          </Link>
          <div className="flex items-center gap-1.5">
            <span className="md:hidden">
              <BellToggle compact />
            </span>
            <span className="hidden md:inline-flex">
              <BellToggle />
            </span>
            <Link
              href="/admin/account"
              title="Tài khoản của tôi / đổi mật khẩu"
              className="hidden min-h-11 items-center gap-2 rounded-lg px-3 text-sm text-stone-600 hover:bg-stone-100 hover:text-stone-900 md:inline-flex"
            >
              <IconUser className="text-stone-500" />
              <span>
                <span className="font-medium text-stone-800">{user.name}</span> · {ROLE_LABEL[user.role]}
              </span>
            </Link>
            <span className="hidden md:inline-flex">
              <SignOutButton />
            </span>
          </div>
        </div>
        <AdminNav items={navItems} newOrders={snapshot.count} />
      </header>
      <NewOrderAlerts initial={snapshot} poll={pollNewOrders} />
      <div className="mx-auto max-w-6xl px-4 pb-28 pt-6 md:pb-10">{children}</div>
    </div>
  );
}
