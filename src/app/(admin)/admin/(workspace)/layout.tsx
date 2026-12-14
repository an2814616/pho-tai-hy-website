import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { AdminNav, NAV_COLLAPSED_COOKIE, type AdminNavGroup, type AdminNavLink } from "@/components/admin/AdminNav";
import { BellToggle, NewOrderAlerts } from "@/components/admin/orders/NewOrderBell";
import { requireUser, type Role } from "@/server/auth/session";
import { newOrdersSnapshot } from "@/server/dal/admin-orders";
import { getOrderingSettings } from "@/server/dal/site";
import { pollNewOrders } from "./orders/actions";

type NavDef = AdminNavLink & { roles: Role[] };
const BOTH: Role[] = ["ADMIN", "EDITOR"];
const ADMIN: Role[] = ["ADMIN"];

/**
 * Menu CMS gom theo việc (bước 48). "Đơn hàng" chỉ hiện khi đang nhận đơn online hoặc còn đơn Mới
 * (đặt hàng tắt thì không chiếm chỗ trên menu).
 */
function navGroups(role: Role, showOrders: boolean): AdminNavGroup[] {
  const groups: { id: string; label: string | null; items: NavDef[] }[] = [
    { id: "main", label: null, items: [{ href: "/admin", label: "Tổng quan", icon: "home", roles: BOTH }] },
    {
      id: "content",
      label: "Nội dung website",
      items: [
        { href: "/admin/homepage", label: "Trang chủ", icon: "homepage", roles: ADMIN },
        { href: "/admin/menu", label: "Thực đơn", icon: "menu", roles: BOTH },
        { href: "/admin/content", label: "Bài viết", icon: "content", roles: BOTH },
        { href: "/admin/media", label: "Thư viện ảnh", icon: "media", roles: BOTH },
        { href: "/admin/settings/site", label: "Chữ, ảnh & SEO", icon: "settings", roles: ADMIN },
      ],
    },
    {
      id: "shop",
      label: "Quán",
      items: [
        ...(showOrders ? [{ href: "/admin/orders", label: "Đơn hàng", icon: "orders", roles: BOTH } as NavDef] : []),
        { href: "/admin/settings/branch", label: "Giờ mở cửa & liên hệ", icon: "hours", roles: ADMIN },
        { href: "/admin/settings/ordering", label: "Đặt hàng online", icon: "store", roles: ADMIN },
      ],
    },
    {
      id: "system",
      label: "Hệ thống",
      items: [
        { href: "/admin/users", label: "Người dùng", icon: "users", roles: ADMIN },
        { href: "/admin/audit", label: "Nhật ký", icon: "audit", roles: ADMIN },
      ],
    },
  ];
  return groups
    .map((group) => ({
      id: group.id,
      label: group.label,
      items: group.items.filter((item) => item.roles.includes(role)).map(({ href, label, icon }) => ({ href, label, icon })),
    }))
    .filter((group) => group.items.length > 0);
}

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
  const [snapshot, ordering, cookieStore] = await Promise.all([newOrdersSnapshot(), getOrderingSettings(), cookies()]);
  const showOrders = ordering.orderingEnabled || snapshot.count > 0;
  const groups = navGroups(user.role, showOrders);
  const primary = showOrders ? ["/admin/orders", "/admin/menu", "/admin/content"] : ["/admin", "/admin/menu", "/admin/content"];
  const collapsed = cookieStore.get(NAV_COLLAPSED_COOKIE)?.value === "1";

  return (
    <div className="min-h-screen md:flex">
      <AdminNav
        groups={groups}
        primary={primary}
        newOrders={snapshot.count}
        collapsed={collapsed}
        user={{ name: user.name, role: ROLE_LABEL[user.role] }}
      />
      <div className="min-w-0 flex-1">
        {/* Điện thoại: thanh đầu có tên quán + chuông. Máy tính: tên quán nằm ở thanh bên, chỉ còn chuông góc phải. */}
        <header className="border-b border-stone-200 bg-white md:border-0 md:bg-transparent">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 md:justify-end md:pt-4">
            <Link href="/admin" className="flex min-h-11 items-baseline gap-2.5 md:hidden" aria-label="Phở Tài Hy – Tổng quan quản trị">
              <span className="font-display text-xl font-semibold text-red-700">Phở Tài Hy</span>
              <span className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-stone-500">Quản trị</span>
            </Link>
            <span className="md:hidden">
              <BellToggle compact />
            </span>
            <span className="hidden md:inline-flex">
              <BellToggle />
            </span>
          </div>
        </header>
        <NewOrderAlerts initial={snapshot} poll={pollNewOrders} />
        <div className="mx-auto max-w-6xl px-4 pb-28 pt-4 md:px-8 md:pb-10 md:pt-2">{children}</div>
      </div>
    </div>
  );
}
