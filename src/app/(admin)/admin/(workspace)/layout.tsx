import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { NewOrderBell } from "@/components/admin/orders/NewOrderBell";
import { SignOutButton } from "@/components/admin/SignOutButton";
import { requireUser, type Role } from "@/server/auth/session";
import { newOrdersSnapshot } from "@/server/dal/admin-orders";
import { pollNewOrders } from "./orders/actions";

type AdminNavItem = { href: string; label: string; roles: Role[] };

const NAV_ITEMS: AdminNavItem[] = [
  { href: "/admin", label: "Tổng quan", roles: ["ADMIN", "EDITOR"] },
  { href: "/admin/orders", label: "Đơn hàng", roles: ["ADMIN", "EDITOR"] },
  { href: "/admin/menu", label: "Thực đơn", roles: ["ADMIN", "EDITOR"] },
  { href: "/admin/content", label: "Bài viết", roles: ["ADMIN", "EDITOR"] },
  { href: "/admin/media", label: "Thư viện ảnh", roles: ["ADMIN", "EDITOR"] },
  { href: "/admin/settings", label: "Cấu hình", roles: ["ADMIN"] },
  { href: "/admin/users", label: "Người dùng", roles: ["ADMIN"] },
  { href: "/admin/audit", label: "Nhật ký", roles: ["ADMIN"] },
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
  const newOrders = snapshot.count;
  const navItems = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/admin" className="font-bold text-red-700">
            Quản trị Phở Tài Hy
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <Link href="/admin/account" className="text-stone-600 hover:text-stone-900 hover:underline" title="Tài khoản của tôi / đổi mật khẩu">
              <span className="hidden sm:inline">{user.name} · {ROLE_LABEL[user.role]}</span>
              <span className="sm:hidden">Tài khoản</span>
            </Link>
            <SignOutButton />
          </div>
        </div>
        <nav aria-label="Menu quản trị" className="mx-auto max-w-6xl px-2">
          <ul className="flex gap-1 overflow-x-auto pb-2">
            {navItems.map((item) => (
              <li key={item.href} className="shrink-0">
                <Link
                  href={item.href}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100"
                >
                  {item.label}
                  {item.href === "/admin/orders" && newOrders > 0 && (
                    <span className="rounded-full bg-red-700 px-1.5 text-xs font-bold text-white">
                      {newOrders}
                      <span className="sr-only"> đơn mới</span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <NewOrderBell initial={snapshot} poll={pollNewOrders} />
      <div className="mx-auto max-w-6xl px-4 py-6">{children}</div>
    </div>
  );
}
